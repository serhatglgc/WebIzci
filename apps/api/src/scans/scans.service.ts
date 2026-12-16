import { existsSync } from 'node:fs';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Evidence, Finding, Page, PersonaRun, Scan } from '@webizci/db';
import {
  compareScans,
  computeQualityScore,
  SCAN_LIMITS,
  sortFindingsByPriority,
  type FindingSummary,
  type PageSummary,
  type PersonaRunSummary,
  type ScanDetail,
  type ScanDiffResult,
  type ScanSummary,
} from '@webizci/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ScanQueueService } from '../queue/scan-queue.service';
import { DomainPermissionService } from './domain-permission.service';
import { CreateScanDto } from './dto/create-scan.dto';

@Injectable()
export class ScansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: ScanQueueService,
    private readonly permissions: DomainPermissionService,
  ) {}

  async create(dto: CreateScanDto): Promise<ScanSummary> {
    const url = new URL(dto.url);
    url.hash = '';
    await this.permissions.verifyTarget(url.toString());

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
        findings: {
          include: { page: true, personaRun: true, evidence: true },
          orderBy: { createdAt: 'asc' },
        },
        personaRuns: {
          include: { _count: { select: { findings: true } } },
          orderBy: { startedAt: 'asc' },
        },
        reports: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    if (!scan) throw new NotFoundException('Tarama bulunamadı');

    const findings = sortFindingsByPriority(scan.findings.map(toFindingSummary));
    const quality = computeQualityScore(findings);

    return {
      ...toScanSummary(scan),
      score: scan.score ?? quality.overall,
      pages: scan.pages.map(toPageSummary),
      findings,
      personaRuns: scan.personaRuns.map(toPersonaRunSummary),
      categoryScores: quality.categories,
      hasReport: scan.reports.length > 0 && existsSync(scan.reports[0].path),
    };
  }

  async cancel(id: string): Promise<ScanSummary> {
    const existing = await this.prisma.scan.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tarama bulunamadı');
    if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(existing.status)) {
      return toScanSummary(existing);
    }

    await this.queue.cancel(id).catch(() => {});
    const updated = await this.prisma.scan.update({
      where: { id },
      data: { status: 'CANCELLED', finishedAt: new Date() },
    });
    return toScanSummary(updated);
  }

  async getDiff(id: string, againstId?: string): Promise<ScanDiffResult | null> {
    const current = await this.prisma.scan.findUnique({
      where: { id },
      include: { pages: true, findings: { include: { page: true } } },
    });
    if (!current) throw new NotFoundException('Tarama bulunamadı');

    const previous = againstId
      ? await this.prisma.scan.findUnique({
          where: { id: againstId },
          include: { findings: { include: { page: true } } },
        })
      : await this.prisma.scan.findFirst({
          where: {
            origin: current.origin,
            status: 'COMPLETED',
            createdAt: { lt: current.createdAt },
          },
          orderBy: { createdAt: 'desc' },
          include: { findings: { include: { page: true } } },
        });

    if (!previous) return null;

    return compareScans({
      currentScanId: current.id,
      previousScanId: previous.id,
      previousCreatedAt: previous.createdAt.toISOString(),
      currentScore: current.score,
      previousScore: previous.score,
      currentPageUrls: current.pages.map((p) => p.url),
      currentFindings: current.findings.map((f) => ({
        id: f.id,
        category: f.category,
        severity: f.severity,
        title: f.title,
        selector: f.selector,
        pageUrl: f.page?.url ?? null,
      })),
      previousFindings: previous.findings.map((f) => ({
        id: f.id,
        category: f.category,
        severity: f.severity,
        title: f.title,
        selector: f.selector,
        pageUrl: f.page?.url ?? null,
      })),
    });
  }

  async getStatus(id: string) {
    const scan = await this.prisma.scan.findUnique({
      where: { id },
      select: { status: true, error: true },
    });
    if (!scan) throw new NotFoundException('Tarama bulunamadı');
    return scan;
  }

  async getReportPath(scanId: string): Promise<string> {
    const report = await this.prisma.report.findFirst({
      where: { scanId },
      orderBy: { createdAt: 'desc' },
    });
    if (!report || !existsSync(report.path)) {
      throw new NotFoundException('PDF raporu bulunamadı');
    }
    return report.path;
  }

  async getEvidenceFile(scanId: string, evidenceId: string): Promise<{ path: string; type: string }> {
    const ev = await this.prisma.evidence.findFirst({
      where: { id: evidenceId, finding: { scanId } },
    });
    if (!ev || !ev.path || !existsSync(ev.path)) {
      throw new NotFoundException('Kanıt dosyası bulunamadı');
    }
    return { path: ev.path, type: ev.type };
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

function toFindingSummary(
  f: Finding & { page: Page | null; personaRun: PersonaRun | null; evidence: Evidence[] },
): FindingSummary {
  return {
    id: f.id,
    category: f.category,
    severity: f.severity,
    title: f.title,
    description: f.description,
    recommendation: f.recommendation,
    selector: f.selector,
    pageUrl: f.page?.url ?? null,
    persona: f.personaRun?.persona ?? null,
    evidence: f.evidence.map((e) => ({
      id: e.id,
      type: e.type,
      hasFile: Boolean(e.path),
      data: (e.data as Record<string, unknown> | null) ?? null,
    })),
  };
}

function toPersonaRunSummary(
  r: PersonaRun & { _count: { findings: number } },
): PersonaRunSummary {
  return {
    id: r.id,
    persona: r.persona,
    status: r.status,
    steps: r.steps,
    findingsCount: r._count.findings,
    startedAt: r.startedAt?.toISOString() ?? null,
    finishedAt: r.finishedAt?.toISOString() ?? null,
  };
}
