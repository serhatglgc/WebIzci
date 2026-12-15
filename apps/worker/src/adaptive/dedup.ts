import type { AuditFinding } from '../audits';
import type { PersonaId } from '../personas';

export interface TaggedFinding {
  finding: AuditFinding;
  pageUrl: string;
  personaId?: PersonaId;
  verifiedCount?: number;
}

export interface DeduplicatedFinding {
  finding: AuditFinding;
  fingerprint: string;
  occurrences: number;
  affectedPages: string[];
  personas: PersonaId[];
  verifiedCount: number;
}

/**
 * Aynı hatanın farklı sayfalarda veya farklı profillerde yakalanan tekrarlarını
 * tekilleştirmek için normalize edilmiş parmak izi üretir.
 */
export function findingFingerprint(finding: AuditFinding): string {
  // "[Dikkatsiz Kullanıcı] " veya "[Adaptif] " gibi önekleri temizle
  const cleanTitle = finding.title
    .replace(/^\[[^\]]+\]\s*/g, '')
    .replace(/\(\d+\s*adet\)/gi, '')
    .replace(/\b\d+\s*ms\b/gi, '<ms>')
    .trim()
    .toLowerCase();

  const selector = (finding.selector ?? '').trim().toLowerCase();
  return `${finding.category}|${cleanTitle}|${selector}`;
}

/**
 * Aynı parmak izine sahip bulguları birleştirir; kaç sayfada ve kaç profilde
 * doğrulandığını açıklama/kanıt metadata'sına işler.
 */
export function deduplicateFindings(items: TaggedFinding[]): DeduplicatedFinding[] {
  const map = new Map<string, DeduplicatedFinding>();

  for (const item of items) {
    const fp = findingFingerprint(item.finding);
    const existing = map.get(fp);

    if (!existing) {
      map.set(fp, {
        finding: { ...item.finding, evidence: [...(item.finding.evidence ?? [])] },
        fingerprint: fp,
        occurrences: 1,
        affectedPages: [item.pageUrl],
        personas: item.personaId ? [item.personaId] : [],
        verifiedCount: item.verifiedCount ?? 1,
      });
      continue;
    }

    existing.occurrences++;
    if (!existing.affectedPages.includes(item.pageUrl)) {
      existing.affectedPages.push(item.pageUrl);
    }
    if (item.personaId && !existing.personas.includes(item.personaId)) {
      existing.personas.push(item.personaId);
    }
    existing.verifiedCount = Math.max(
      existing.verifiedCount + (item.verifiedCount ?? 0),
      existing.personas.length,
    );
  }

  return [...map.values()].map((entry) => {
    const notes: string[] = [];
    if (entry.occurrences > 1) {
      notes.push(`${entry.occurrences} kez (${entry.affectedPages.length} sayfa) tespit edildi`);
    }
    if (entry.personas.length > 1) {
      notes.push(`${entry.personas.length} farklı profille doğrulandı: ${entry.personas.join(', ')}`);
    }
    if (notes.length > 0) {
      entry.finding.description = `${entry.finding.description} [${notes.join('; ')}]`;
    }
    return entry;
  });
}
