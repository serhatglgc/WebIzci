import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { attachRuntimeCollector, type AuditFinding } from '../audits';
import type { LlmProvider } from '../llm';
import { executeAction, type AgentAction, type TraceStep } from './actions';
import { extractPageState, type PageStateSummary } from './page-state';
import { ALL_PERSONA_IDS, PERSONA_PROFILES, type PersonaId, type PersonaProfile } from './profiles';

export interface PersonaRunResult {
  personaId: PersonaId;
  personaName: string;
  stepsExecuted: number;
  blockedActions: number;
  trace: TraceStep[];
  tracePath: string | null;
  findings: AuditFinding[];
  error: string | null;
}

export interface RunPersonasOptions {
  browser: Browser;
  startUrl: string;
  userAgent: string;
  llm: LlmProvider;
  personas?: PersonaId[];
  concurrency?: number;
  allowDestructive?: boolean;
  traceDir?: string;
  onPersonaStart?: (profile: PersonaProfile) => Promise<void> | void;
  onPersonaComplete?: (result: PersonaRunResult) => Promise<void> | void;
}

async function decideNextAction(
  llm: LlmProvider,
  profile: PersonaProfile,
  state: PageStateSummary,
  step: number,
  usedSelectors: Set<string>,
  allowDestructive: boolean,
): Promise<AgentAction> {
  // Klavye profili yalnızca Tab/Enter ile ilerler; LLM çağırmaya gerek yok
  if (profile.id !== 'keyboard' && llm.name !== 'heuristic-fallback') {
    try {
      const compactElements = state.elements.slice(0, 20).map((e) => ({
        i: e.index,
        tag: e.tag,
        type: e.type,
        text: e.text,
        href: e.href,
      }));

      const decision = await llm.generateJson<{
        type?: string;
        elementIndex?: number;
        text?: string;
        deltaY?: number;
      }>([
        {
          role: 'system',
          content:
            `${profile.systemPrompt}\n` +
            'Sadece geçerli JSON döndür: {"type":"click"|"dblclick"|"type"|"scroll"|"back"|"wait"|"done", "elementIndex":number, "text":string, "deltaY":number}.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            step,
            url: state.url,
            title: state.title,
            elements: compactElements,
          }),
        },
      ]);

      if (decision?.type) {
        if (
          (decision.type === 'click' || decision.type === 'dblclick') &&
          typeof decision.elementIndex === 'number' &&
          state.elements[decision.elementIndex]
        ) {
          return { type: decision.type, elementIndex: decision.elementIndex };
        }
        if (
          decision.type === 'type' &&
          typeof decision.elementIndex === 'number' &&
          typeof decision.text === 'string' &&
          state.elements[decision.elementIndex]
        ) {
          return { type: 'type', elementIndex: decision.elementIndex, text: decision.text };
        }
        if (decision.type === 'scroll') {
          return { type: 'scroll', deltaY: Number(decision.deltaY ?? 400) };
        }
        if (decision.type === 'back') return { type: 'back' };
        if (decision.type === 'done') return { type: 'done' };
      }
    } catch {
      // LLM zaman aşımı/hatası durumunda profilin kural tabanlı politikasına düş
    }
  }

  return profile.chooseHeuristicAction(state, step, usedSelectors, allowDestructive);
}

/**
 * Tek bir sanal kullanıcı profilini kendi izole tarayıcı bağlamında (BrowserContext) yürütür.
 */
export async function runSinglePersona(
  profile: PersonaProfile,
  opts: Omit<RunPersonasOptions, 'personas' | 'concurrency' | 'onPersonaStart' | 'onPersonaComplete'>,
): Promise<PersonaRunResult> {
  const origin = new URL(opts.startUrl).origin;
  const trace: TraceStep[] = [];
  const findings: AuditFinding[] = [];
  const usedSelectors = new Set<string>();
  let blockedActions = 0;

  const context = await opts.browser.newContext({
    viewport: profile.viewport,
    hasTouch: profile.hasTouch,
    isMobile: profile.isMobile,
    userAgent: opts.userAgent,
  });

  try {
    const page = await context.newPage();

    // Yavaş bağlantı profili için CDP ağ kısıtlaması
    if (profile.networkThrottle) {
      try {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: profile.networkThrottle.latency,
          downloadThroughput: profile.networkThrottle.downloadThroughput,
          uploadThroughput: profile.networkThrottle.uploadThroughput,
        });
      } catch {
        // CDP başarısız olursa normal ağda devam et
      }
    }

    const runtime = attachRuntimeCollector(page);
    let invisibleFocusCount = 0;
    const focusHistory: string[] = [];

    try {
      await page.goto(opts.startUrl, {
        waitUntil: 'domcontentloaded',
        timeout: Math.max(profile.actionTimeoutMs * 3, 15_000),
      });

      for (let step = 0; step < profile.maxSteps; step++) {
        const state = await extractPageState(page);
        const action = await decideNextAction(
          opts.llm,
          profile,
          state,
          step,
          usedSelectors,
          Boolean(opts.allowDestructive),
        );

        if (action.type === 'done') {
          trace.push({
            step,
            timestamp: new Date().toISOString(),
            url: page.url(),
            action,
            durationMs: 0,
          });
          break;
        }

        const traceStep = await executeAction(page, action, state, {
          step,
          origin,
          timeoutMs: profile.actionTimeoutMs,
          allowDestructive: opts.allowDestructive,
        });
        trace.push(traceStep);
        if (traceStep.blocked) blockedActions++;

        // Klavye kullanıcısı: Tab sonrası odak görünürlüğü ve odak tuzağı kontrolü
        if (profile.id === 'keyboard' && action.type === 'tab') {
          const focusInfo = await page.evaluate(() => {
            const el = document.activeElement as HTMLElement | null;
            if (!el || el === document.body || el === document.documentElement) {
              return { selector: null, visibleRing: true };
            }
            const st = window.getComputedStyle(el);
            const hasOutline = st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0;
            const hasBoxShadow = st.boxShadow !== 'none' && st.boxShadow !== '';
            const selector = el.id ? `#${CSS.escape(el.id)}` : el.tagName.toLowerCase();
            return { selector, visibleRing: hasOutline || hasBoxShadow };
          });

          if (focusInfo.selector) {
            focusHistory.push(focusInfo.selector);
            if (!focusInfo.visibleRing) invisibleFocusCount++;
          }
        }

        if (profile.stepDelayMs > 0) {
          await page.waitForTimeout(profile.stepDelayMs);
        }
      }
    } finally {
      runtime.detach();
    }

    // Etkileşim sırasında ortaya çıkan JS / API hatalarını profil etiketiyle kaydet
    const runtimeFindings = runtime.getFindings(page.url() || opts.startUrl);
    for (const rf of runtimeFindings) {
      findings.push({
        ...rf,
        title: `[${profile.name}] ${rf.title}`,
      });
    }

    // Klavye odak görünürlüğü bulgusu
    if (profile.id === 'keyboard' && invisibleFocusCount > 0) {
      findings.push({
        category: 'ACCESSIBILITY',
        severity: 'MEDIUM',
        title: `[${profile.name}] Görünür klavye odak göstergesi (focus ring) eksik`,
        description: `Tab ile gezilen ${invisibleFocusCount} etkileşimli öğede görünür outline veya box-shadow odak göstergesi tespit edilmedi.`,
        recommendation:
          'outline: none kullanmaktan kaçının veya :focus-visible seçicisi ile belirgin bir odak çerçevesi tanımlayın.',
        evidence: [{ type: 'DOM', data: { persona: profile.id, invisibleFocusCount } }],
      });
    }

    // Klavye odak tuzağı kontrolü (ardışık 4+ Tab aynı öğede kalıyorsa)
    if (profile.id === 'keyboard' && focusHistory.length >= 4) {
      const last4 = focusHistory.slice(-4);
      if (last4.every((s) => s === last4[0])) {
        findings.push({
          category: 'ACCESSIBILITY',
          severity: 'HIGH',
          title: `[${profile.name}] Klavye odak tuzağı (focus trap) şüphesi`,
          description: `Ardışık 4 Tab basımında odak aynı öğede (${last4[0]}) takılı kaldı.`,
          recommendation:
            'Klavye kullanıcılarının Tab/Escape ile bileşenden çıkabildiğini doğrulayın.',
          selector: last4[0],
          evidence: [{ type: 'DOM', data: { persona: profile.id, stuckSelector: last4[0] } }],
        });
      }
    }

    // Eylem izini diske kaydet
    let tracePath: string | null = null;
    if (opts.traceDir) {
      await mkdir(opts.traceDir, { recursive: true });
      tracePath = join(opts.traceDir, `trace-${profile.id}.json`);
      await writeFile(tracePath, JSON.stringify({ persona: profile.id, startUrl: opts.startUrl, trace }, null, 2));
      for (const f of findings) {
        f.evidence = [...(f.evidence ?? []), { type: 'TRACE', path: tracePath }];
      }
    }

    return {
      personaId: profile.id,
      personaName: profile.name,
      stepsExecuted: trace.length,
      blockedActions,
      trace,
      tracePath,
      findings,
      error: null,
    };
  } catch (err) {
    return {
      personaId: profile.id,
      personaName: profile.name,
      stepsExecuted: trace.length,
      blockedActions,
      trace,
      tracePath: null,
      findings,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    await context.close();
  }
}

/**
 * Seçilen tüm sanal kullanıcı profillerini paralel (sınırlı eşzamanlılık ile) çalıştırır.
 */
export async function runPersonas(opts: RunPersonasOptions): Promise<PersonaRunResult[]> {
  const ids = opts.personas ?? ALL_PERSONA_IDS;
  const concurrency = Math.max(1, opts.concurrency ?? 3);
  const results: PersonaRunResult[] = [];

  for (let i = 0; i < ids.length; i += concurrency) {
    const batch = ids.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (id) => {
        const profile = PERSONA_PROFILES[id];
        await opts.onPersonaStart?.(profile);
        const res = await runSinglePersona(profile, opts);
        await opts.onPersonaComplete?.(res);
        return res;
      }),
    );
    results.push(...batchResults);
  }

  return results;
}
