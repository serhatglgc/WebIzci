import type { Page } from 'playwright';

export interface InteractiveElement {
  index: number;
  tag: string;
  role: string | null;
  type: string | null;
  text: string;
  placeholder: string | null;
  href: string | null;
  selector: string;
  disabled: boolean;
  required: boolean;
}

export interface PageStateSummary {
  url: string;
  title: string;
  headings: string[];
  focusedSelector: string | null;
  elements: InteractiveElement[];
}

/**
 * Sayfanın etkileşimli öğelerini ve başlıklarını LLM veya kural motoru için
 * kompakt (düşük token) bir JSON özetine dönüştürür.
 */
export async function extractPageState(page: Page, maxElements = 35): Promise<PageStateSummary> {
  return page.evaluate((limit: number) => {
    const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
      .map((h) => (h.textContent ?? '').trim())
      .filter(Boolean)
      .slice(0, 6);

    const active = document.activeElement;
    let focusedSelector: string | null = null;
    if (active && active !== document.body && active !== document.documentElement) {
      const aTag = active.tagName.toLowerCase();
      focusedSelector = active.id ? `#${CSS.escape(active.id)}` : aTag;
    }

    const candidates = Array.from(
      document.querySelectorAll(
        'a[href], button, input, select, textarea, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"])',
      ),
    );

    const elements: InteractiveElement[] = [];
    for (let i = 0; i < candidates.length && elements.length < limit; i++) {
      const el = candidates[i] as HTMLElement;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const tag = el.tagName.toLowerCase();
      let selector = tag;
      if (el.id) {
        selector = `#${CSS.escape(el.id)}`;
      } else if (el.getAttribute('name')) {
        selector = `${tag}[name="${CSS.escape(el.getAttribute('name')!)}"]`;
      } else if (el.getAttribute('data-testid')) {
        selector = `[data-testid="${CSS.escape(el.getAttribute('data-testid')!)}"]`;
      } else if (el.classList.length > 0) {
        selector = `${tag}.${Array.from(el.classList)
          .slice(0, 2)
          .map((c) => CSS.escape(c))
          .join('.')}`;
      } else {
        // Benzersiz konum seçicisi (nth-of-type)
        let nth = 1;
        let sib = el.previousElementSibling;
        while (sib) {
          if (sib.tagName === el.tagName) nth++;
          sib = sib.previousElementSibling;
        }
        selector = `${tag}:nth-of-type(${nth})`;
      }

      const rawText = (
        el.getAttribute('aria-label') ||
        el.textContent ||
        (el as HTMLInputElement).value ||
        ''
      )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60);

      elements.push({
        index: elements.length,
        tag,
        role: el.getAttribute('role'),
        type: el.getAttribute('type'),
        text: rawText,
        placeholder: el.getAttribute('placeholder'),
        href: el.getAttribute('href'),
        selector,
        disabled: Boolean((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true'),
        required: Boolean((el as HTMLInputElement).required),
      });
    }

    return {
      url: window.location.href,
      title: document.title ?? '',
      headings,
      focusedSelector,
      elements,
    };
  }, maxElements);
}
