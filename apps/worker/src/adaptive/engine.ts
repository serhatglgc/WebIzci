import type { Browser } from 'playwright';
import { attachRuntimeCollector, type AuditFinding } from '../audits';
import type { LlmProvider } from '../llm';
import {
  ALL_PERSONA_IDS,
  executeAction,
  extractPageState,
  PERSONA_PROFILES,
  type PersonaId,
} from '../personas';
import { BudgetTracker, DEFAULT_ADAPTIVE_BUDGET, type AdaptiveBudget, type BudgetUsage } from './budget';
import {
  deduplicateFindings,
  findingFingerprint,
  type DeduplicatedFinding,
  type TaggedFinding,
} from './dedup';
import {
  rankAreas,
  selectComplementaryPersona,
  type AreaPriorityScore,
  type AreaStats,
} from './priority';
import { generateAdaptiveScenarios, type TestScenario } from './scenarios';

export interface AdaptiveEngineOptions {
  browser: Browser;
  origin: string;
  pageUrls: string[];
  initialFindings: TaggedFinding[];
  llm: LlmProvider;
  userAgent: string;
  budget?: Partial<AdaptiveBudget>;
  allowDestructive?: boolean;
  log?: (level: 'info' | 'warn' | 'error', message: string) => Promise<unknown> | void;
}

export interface AdaptiveEngineResult {
  findings: DeduplicatedFinding[];
  scenariosExecuted: number;
  verifiedCount: number;
  areaPriorities: AreaPriorityScore[];
  budgetUsage: BudgetUsage;
}

async function runScenarioInContext(
  browser: Browser,
  scenario: TestScenario,
  personaId: PersonaId,
  opts: {
    origin: string;
    userAgent: string;
    allowDestructive: boolean;
    budget: BudgetTracker;
  },
): Promise<AuditFinding[]> {
  const profile = PERSONA_PROFILES[personaId];
  const context = await browser.newContext({
    viewport: profile.viewport,
    hasTouch: profile.hasTouch,
    isMobile: profile.isMobile,
    userAgent: opts.userAgent,
  });

  try {
    const page = await context.newPage();
    const runtime = attachRuntimeCollector(page);
    try {
      await page.goto(scenario.targetUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      for (let i = 0; i < scenario.steps.length; i++) {
        if (!opts.budget.canRunStep()) break;
        const state = await extractPageState(page);
        await executeAction(page, scenario.steps[i], state, {
          step: i,
          origin: opts.origin,
          timeoutMs: profile.actionTimeoutMs,
          allowDestructive: opts.allowDestructive,
        });
        opts.budget.consumeStep();
      }
      await page.waitForTimeout(150);
    } finally {
      runtime.detach();
    }

    return runtime.getFindings(page.url() || scenario.targetUrl).map((f) => ({
      ...f,
      title: `[Adaptif · ${profile.name}] ${f.title}`,
    }));
  } catch {
    return [];
  } finally {
    await context.close();
  }
}

/**
 * Profil Tabanlı Adaptif Hata Keşif Motoru (PB-ABD):
 * 1. Sayfaları hata yoğunluğu, profil çeşitliliği, önem ve keşfedilmemişliğe göre sıralar.
 * 2. En yüksek öncelikli alan + tamamlayıcı profil için yeni senaryolar üretir ve yürütür.
 * 3. Yeni bulgularla alan puanlarını günceller (geri besleme döngüsü).
 * 4. Hata üreten senaryoları farklı bir profille yeniden sınar (yanlış alarm azaltma).
 * 5. Bulguları parmak izine göre tekilleştirir.
 */
export async function runAdaptiveTesting(opts: AdaptiveEngineOptions): Promise<AdaptiveEngineResult> {
  const budget = new BudgetTracker({ ...DEFAULT_ADAPTIVE_BUDGET, ...opts.budget });
  const allowDestructive = Boolean(opts.allowDestructive);

  // 1. Alan istatistiklerini başlat
  const areaMap = new Map<string, AreaStats>();
  const ensureArea = (url: string): AreaStats => {
    let area = areaMap.get(url);
    if (!area) {
      area = {
        url,
        visits: 0,
        findings: [],
        personasTested: new Set(),
        personasWithFindings: new Set(),
      };
      areaMap.set(url, area);
    }
    return area;
  };

  for (const url of opts.pageUrls) ensureArea(url);
  for (const item of opts.initialFindings) {
    const area = ensureArea(item.pageUrl);
    area.findings.push(item.finding);
    if (item.personaId) {
      area.personasTested.add(item.personaId);
      area.personasWithFindings.add(item.personaId);
    }
  }

  const discovered: TaggedFinding[] = [];
  const scenariosWithFindings: {
    scenario: TestScenario;
    fingerprints: Set<string>;
  }[] = [];
  let scenariosExecuted = 0;

  // 2. Adaptif geri besleme döngüsü
  while (budget.canIterate() && areaMap.size > 0) {
    budget.consumeIteration();

    const ranked = rankAreas([...areaMap.values()]);
    const top = ranked[0];
    if (!top) break;

    const area = areaMap.get(top.url)!;
    const personaId = selectComplementaryPersona(area);
    area.visits++;
    area.personasTested.add(personaId);

    await opts.log?.(
      'info',
      `Adaptif tur: ${area.url} (öncelik=${top.score}) · profil=${PERSONA_PROFILES[personaId].name}`,
    );

    // Hedef sayfanın güncel durumunu çıkar
    const probeCtx = await opts.browser.newContext({ userAgent: opts.userAgent });
    let state;
    try {
      const probePage = await probeCtx.newPage();
      await probePage.goto(area.url, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      state = await extractPageState(probePage);
    } catch {
      continue;
    } finally {
      await probeCtx.close();
    }

    const scenarios = await generateAdaptiveScenarios({
      llm: opts.llm,
      state,
      personaId,
      existingFindings: area.findings,
      budget,
      allowDestructive,
    });

    for (const scenario of scenarios) {
      if (!budget.canRunStep()) break;
      scenariosExecuted++;

      const found = await runScenarioInContext(opts.browser, scenario, personaId, {
        origin: opts.origin,
        userAgent: opts.userAgent,
        allowDestructive,
        budget,
      });

      if (found.length > 0) {
        area.findings.push(...found);
        area.personasWithFindings.add(personaId);

        const fps = new Set<string>();
        for (const f of found) {
          fps.add(findingFingerprint(f));
          discovered.push({
            finding: f,
            pageUrl: area.url,
            personaId,
            verifiedCount: 1,
          });
        }
        scenariosWithFindings.push({ scenario, fingerprints: fps });
      }
    }
  }

  // 3. Farklı profille yeniden sınama (doğrulama → yanlış alarm azaltma)
  let verifiedCount = 0;
  for (const item of scenariosWithFindings.slice(0, 3)) {
    if (!budget.canRunStep()) break;
    const altPersona =
      ALL_PERSONA_IDS.find((p) => p !== item.scenario.personaId && p !== 'keyboard') ?? 'novice';

    const retestFindings = await runScenarioInContext(opts.browser, item.scenario, altPersona, {
      origin: opts.origin,
      userAgent: opts.userAgent,
      allowDestructive,
      budget,
    });
    scenariosExecuted++;

    for (const rf of retestFindings) {
      const fp = findingFingerprint(rf);
      if (item.fingerprints.has(fp)) {
        verifiedCount++;
        discovered.push({
          finding: rf,
          pageUrl: item.scenario.targetUrl,
          personaId: altPersona,
          verifiedCount: 1,
        });
      }
    }
  }

  // 4. Bulgu tekilleştirme
  const deduplicated = deduplicateFindings(discovered);
  const finalPriorities = rankAreas([...areaMap.values()]);

  return {
    findings: deduplicated,
    scenariosExecuted,
    verifiedCount,
    areaPriorities: finalPriorities,
    budgetUsage: budget.getUsage(),
  };
}
