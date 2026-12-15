import { Injectable, NotFoundException } from '@nestjs/common';
import type { Finding, Page, Scan } from '@webizci/db';
import {
  SCAN_LIMITS,
  type FindingSummary,
  type PageSummary,
  type ScanDetail,
  type ScanSummary,
} from '@webizci/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ScanQueueService } from '../queue/scan-queue.service';
import { CreateScanDto } from './dto/create-scan.dto';

@Injectable()
export class ScansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: ScanQueueService,
  ) {}

  async create(dto: CreateScanDto): Promise<ScanSummary> {
    const url = new URL(dto.url);
    url.hash = '';

    const scan = await this.prisma.scan.create({
      data: {
        url: url.toString(),
        origin: url.origin,
        maxPages: dto.maxPages ?? SCAN_LIMITS.maxPages.default,
        maxDepth: dto.maxDepth ?? SCAN_LIMITS.maxDepth.default,
      },
    });

    try {
      await this.queue.enqueue(scan.id);
    } catch (err) {
      await this.prisma.scan.update({
        where: { id: scan.id },
        data: { status: 'FAILED', error: 'Kuyruğa eklenemedi (Redis çalışıyor mu?)' },
      });
      throw err;
    }

    return toScanSummary(scan);
  }

  async list(): Promise<ScanSummary[]> {
    const scans = await this.prisma.scan.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });
    return scans.map(toScanSummary);
  }

  async get(id: string): Promise<ScanDetail> {
    const scan = await this.prisma.scan.findUnique({
      where: { id },
      include: {
        pages: { orderBy: { createdAt: 'asc' } },
        findings: { include: { page: true }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (!scan) throw new NotFoundException('Tarama bulunamadı');

    return {
      ...toScanSummary(scan),
      pages: scan.pages.map(toPageSummary),
      findings: scan.findings.map(toFindingSummary),
    };
  }

  async getStatus(id: string) {
    const scan = await this.prisma.scan.findUnique({
      where: { id },
      select: { status: true, error: true },
    });
    if (!scan) throw new NotFoundException('Tarama bulunamadı');
    return scan;
  }
}

function toScanSummary(s: Scan): ScanSummary {
  return {
    id: s.id,
    url: s.url,
    status: s.status,
    maxPages: s.maxPages,
    maxDepth: s.maxDepth,
    pagesFound: s.pagesFound,
    pagesScanned: s.pagesScanned,
    score: s.score,
    error: s.error,
    createdAt: s.createdAt.toISOString(),
    startedAt: s.startedAt?.toISOString() ?? null,
    finishedAt: s.finishedAt?.toISOString() ?? null,
  };
}

function toPageSummary(p: Page): PageSummary {
  return {
    id: p.id,
    url: p.url,
    depth: p.depth,
    statusCode: p.statusCode,
    contentType: p.contentType,
    title: p.title,
    loadTimeMs: p.loadTimeMs,
    error: p.error,
  };
}

function toFindingSummary(f: Finding & { page: Page | null }): FindingSummary {
  return {
    id: f.id,
    category: f.category,
    severity: f.severity,
    title: f.title,
    description: f.description,
    recommendation: f.recommendation,
    pageUrl: f.page?.url ?? null,
  };
}
