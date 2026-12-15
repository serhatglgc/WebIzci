import type { Page } from 'playwright';
import type { InteractiveElement, PageStateSummary } from './page-state';
import { checkActionSafety } from './safety';

export type AgentAction =
  | { type: 'click'; elementIndex: number }
  | { type: 'dblclick'; elementIndex: number }
  | { type: 'type'; elementIndex: number; text: string }
  | { type: 'scroll'; deltaY: number }
  | { type: 'back' }
  | { type: 'tab' }
  | { type: 'enter' }
  | { type: 'wait'; ms: number }
  | { type: 'done'; reason?: string };

export interface TraceStep {
  step: number;
  timestamp: string;
  url: string;
  action: AgentAction;
  targetSelector?: string;
  targetText?: string;
  blocked?: boolean;
  error?: string;
  durationMs: number;
}

export interface ExecuteActionOptions {
  step: number;
  origin: string;
  timeoutMs?: number;
  allowDestructive?: boolean;
}

/**
 * Bir ajan eylemini sayfada yürütür ve tekrar oynatılabilir bir iz (TraceStep) döndürür.
 */
export async function executeAction(
  page: Page,
  action: AgentAction,
  state: PageStateSummary,
  opts: ExecuteActionOptions,
): Promise<TraceStep> {
  const startedAt = Date.now();
  const timeout = opts.timeoutMs ?? 5_000;
  let target: InteractiveElement | undefined;

  if (action.type === 'click' || action.type === 'dblclick' || action.type === 'type') {
    target = state.elements[action.elementIndex];
    if (!target) {
      return {
        step: opts.step,
        timestamp: new Date().toISOString(),
        url: page.url(),
        action,
        error: `Geçersiz öğe indeksi: ${action.elementIndex}`,
        durationMs: Date.now() - startedAt,
      };
    }

    // Dış siteye çıkacak tıklamaları engelle (aynı origin sınırı)
    if (target.href && (action.type === 'click' || action.type === 'dblclick')) {
      try {
        const dest = new URL(target.href, page.url());
        if (dest.origin !== opts.origin) {
          return {
            step: opts.step,
            timestamp: new Date().toISOString(),
            url: page.url(),
            action,
            targetSelector: target.selector,
            targetText: target.text,
            blocked: true,
            error: `Dış alan adına çıkış engellendi: ${dest.origin}`,
            durationMs: Date.now() - startedAt,
          };
        }
      } catch {
        // geçersiz href
      }
    }

    // Güvenlik kısıtı: ödeme/silme vb.
    const safety = checkActionSafety(target, opts.allowDestructive);
    if (!safety.allowed) {
      return {
        step: opts.step,
        timestamp: new Date().toISOString(),
        url: page.url(),
        action,
        targetSelector: target.selector,
        targetText: target.text,
        blocked: true,
        error: safety.reason,
        durationMs: Date.now() - startedAt,
      };
    }
  }

  try {
    switch (action.type) {
      case 'click':
        await page.locator(target!.selector).first().click({ timeout });
        break;
      case 'dblclick':
        await page.locator(target!.selector).first().dblclick({ timeout });
        break;
      case 'type':
        await page.locator(target!.selector).first().fill(action.text, { timeout });
        break;
      case 'scroll':
        await page.mouse.wheel(0, action.deltaY);
        break;
      case 'back':
        await page.goBack({ timeout }).catch(() => {});
        break;
      case 'tab':
        await page.keyboard.press('Tab');
        break;
      case 'enter':
        await page.keyboard.press('Enter');
        break;
      case 'wait':
        await page.waitForTimeout(Math.min(action.ms, 3_000));
        break;
      case 'done':
        break;
    }

    return {
      step: opts.step,
      timestamp: new Date().toISOString(),
      url: page.url(),
      action,
      targetSelector: target?.selector,
      targetText: target?.text,
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      step: opts.step,
      timestamp: new Date().toISOString(),
      url: page.url(),
      action,
      targetSelector: target?.selector,
      targetText: target?.text,
      error: err instanceof Error ? err.message.split('\n')[0] : String(err),
      durationMs: Date.now() - startedAt,
    };
  }
}

/**
 * Kaydedilmiş bir ajan eylem izini (trace) baştan sona tekrar oynatır.
 */
export async function replayTrace(
  page: Page,
  startUrl: string,
  trace: TraceStep[],
  timeoutMs = 5_000,
): Promise<{ executed: number; failed: number }> {
  await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  let executed = 0;
  let failed = 0;

  for (const item of trace) {
    if (item.blocked || item.action.type === 'done') continue;
    try {
      switch (item.action.type) {
        case 'click':
          if (item.targetSelector) {
            await page.locator(item.targetSelector).first().click({ timeout: timeoutMs });
          }
          break;
        case 'dblclick':
          if (item.targetSelector) {
            await page.locator(item.targetSelector).first().dblclick({ timeout: timeoutMs });
          }
          break;
        case 'type':
          if (item.targetSelector) {
            await page.locator(item.targetSelector).first().fill(item.action.text, { timeout: timeoutMs });
          }
          break;
        case 'scroll':
          await page.mouse.wheel(0, item.action.deltaY);
          break;
        case 'back':
          await page.goBack({ timeout: timeoutMs }).catch(() => {});
          break;
        case 'tab':
          await page.keyboard.press('Tab');
          break;
        case 'enter':
          await page.keyboard.press('Enter');
          break;
        case 'wait':
          await page.waitForTimeout(Math.min(item.action.ms, 1_500));
          break;
      }
      executed++;
    } catch {
      failed++;
    }
  }

  return { executed, failed };
}
