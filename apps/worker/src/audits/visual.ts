import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from 'playwright';
import type { AuditFinding } from './types';

export interface ViewportSpec {
  name: 'mobile' | 'tablet' | 'desktop';
  label: string;
  width: number;
  height: number;
  isTouch: boolean;
}

export const VIEWPORTS: ViewportSpec[] = [
  { name: 'desktop', label: 'Masaüstü (1440×900)', width: 1440, height: 900, isTouch: false },
  { name: 'tablet', label: 'Tablet (768×1024)', width: 768, height: 1024, isTouch: true },
  { name: 'mobile', label: 'Mobil (390×844)', width: 390, height: 844, isTouch: true },
];

export const VISUAL_THRESHOLDS = {
  overflowTolerancePx: Number(process.env.VISUAL_OVERFLOW_PX ?? 2),
  minTouchTargetPx: Number(process.env.VISUAL_MIN_TOUCH_PX ?? 44),
  minFontSizePx: Number(process.env.VISUAL_MIN_FONT_PX ?? 12),
  minOverlapRatio: Number(process.env.VISUAL_MIN_OVERLAP_RATIO ?? 0.25),
} as const;

export interface VisualAuditOptions {
  viewports?: ViewportSpec[];
  screenshotDir?: string;
  filePrefix?: string;
}

export interface VisualAuditResult {
  findings: AuditFinding[];
  screenshots: { viewport: string; path: string }[];
}

/**
 * Verilen CSS seçicilerini sayfada kırmızı çerçeveyle işaretleyip ekran görüntüsü alır,
 * ardından geçici işaretlemeleri temizler.
 */
export async function captureHighlightedScreenshot(
  page: Page,
  selectors: string[],
  outPath: string,
): Promise<string | null> {
  const unique = [...new Set(selectors.filter(Boolean))].slice(0, 10);
  if (unique.length === 0) return null;

  try {
    await page.evaluate((sels: string[]) => {
      const overlayId = '__webizci_highlight_overlay__';
      document.getElementById(overlayId)?.remove();
      const container = document.createElement('div');
      container.id = overlayId;
      container.style.cssText =
        'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';

      for (let i = 0; i < sels.length; i++) {
        let el: Element | null = null;
        try {
          el = document.querySelector(sels[i]);
        } catch {
          continue;
        }
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        const box = document.createElement('div');
        box.style.cssText =
          `position:fixed;left:${rect.left}px;top:${rect.top}px;` +
          `width:${rect.width}px;height:${rect.height}px;` +
          'outline:3px solid #ef4444;background:rgba(239,68,68,0.12);box-sizing:border-box;';

        const tag = document.createElement('span');
        tag.textContent = `#${i + 1}`;
        tag.style.cssText =
          'position:absolute;top:-18px;left:0;background:#ef4444;color:#fff;' +
          'font:bold 11px/16px sans-serif;padding:0 4px;border-radius:2px;';
        box.appendChild(tag);
        container.appendChild(box);
      }

      document.body.appendChild(container);
    }, unique);

    await page.screenshot({ path: outPath, fullPage: false });
    return outPath;
  } catch {
    return null;
  } finally {
    await page
      .evaluate(() => document.getElementById('__webizci_highlight_overlay__')?.remove())
      .catch(() => {});
  }
}

/**
 * Farklı ekran boyutlarında (masaüstü, tablet, mobil) DOM bounding-box analizi yapar:
 * - Yatay taşma (horizontal overflow)
 * - Ekran dışı öğeler (off-screen)
 * - Etkileşimli öğe örtüşmesi (overlap)
 * - Küçük dokunma hedefleri (< 44×44 px, mobil/tablet)
 * - Okunamayan küçük yazı boyutu (< 12 px)
 * Hatalı öğeler bulunduğunda işaretlenmiş ekran görüntüsü (highlight) kaydeder.
 */
export async function auditPageVisual(
  page: Page,
  opts: VisualAuditOptions = {},
): Promise<VisualAuditResult> {
  const viewports = opts.viewports ?? VIEWPORTS;
  const findings: AuditFinding[] = [];
  const screenshots: { viewport: string; path: string }[] = [];

  if (opts.screenshotDir) {
    await mkdir(opts.screenshotDir, { recursive: true });
  }

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    if (opts.screenshotDir && opts.filePrefix) {
      const vpPath = join(opts.screenshotDir, `${opts.filePrefix}-${vp.name}.png`);
      try {
        await page.screenshot({ path: vpPath, fullPage: false });
        screenshots.push({ viewport: vp.name, path: vpPath });
      } catch {
        // ekran görüntüsü başarısız olursa analize devam et
      }
    }

    const analysis = await page.evaluate((isTouch: boolean) => {
      const vw = window.innerWidth;
      const scrollWidth = document.documentElement.scrollWidth;
      const hasOverflow = scrollWidth > vw + 2;

      const overflowSelectors: string[] = [];
      const offscreenSelectors: string[] = [];
      const smallTouchTargets: { selector: string; width: number; height: number }[] = [];
      const smallFonts: { selector: string; fontSize: number; text: string }[] = [];

      const interactiveEls: { el: Element; selector: string; rect: DOMRect }[] = [];
      const allEls = Array.from(document.querySelectorAll('body *'));

      for (let idx = 0; idx < allEls.length; idx++) {
        const el = allEls[idx];
        const tag = el.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'meta' || tag === 'link') {
          continue;
        }

        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
          continue;
        }

        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        // Basit benzersiz seçici üret
        let selector = tag;
        if (el.id) {
          selector = `#${CSS.escape(el.id)}`;
        } else if (el.classList.length > 0) {
          selector = `${tag}.${Array.from(el.classList)
            .slice(0, 2)
            .map((c) => CSS.escape(c))
            .join('.')}`;
        }

        // 1. Yatay taşan öğeler
        if (hasOverflow && rect.right > vw + 2 && overflowSelectors.length < 8) {
          overflowSelectors.push(selector);
        }

        // 2. Tamamen ekran dışında (yatayda) kalan etkileşimli/içerik öğeleri
        if ((rect.right < -2 || rect.left > vw + 2) && offscreenSelectors.length < 8) {
          offscreenSelectors.push(selector);
        }

        // 3. Etkileşimli öğeler: örtüşme ve küçük dokunma hedefi
        const isInteractive =
          tag === 'a' ||
          tag === 'button' ||
          tag === 'input' ||
          tag === 'select' ||
          tag === 'textarea' ||
          el.getAttribute('role') === 'button';

        if (isInteractive) {
          interactiveEls.push({ el, selector, rect });
          if (isTouch && (rect.width < 44 || rect.height < 44) && smallTouchTargets.length < 10) {
            smallTouchTargets.push({
              selector,
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            });
          }
        }

        // 4. Okunamayan küçük yazı boyutu (< 12px) — doğrudan metin içeren öğeler
        let directText = '';
        for (let c = 0; c < el.childNodes.length; c++) {
          if (el.childNodes[c].nodeType === Node.TEXT_NODE) {
            directText += el.childNodes[c].textContent ?? '';
          }
        }
        const trimmed = directText.trim();
        if (trimmed.length >= 2) {
          const fs = parseFloat(style.fontSize);
          if (!Number.isNaN(fs) && fs > 0 && fs < 12 && smallFonts.length < 8) {
            smallFonts.push({ selector, fontSize: Number(fs.toFixed(1)), text: trimmed.slice(0, 40) });
          }
        }
      }

      // 5. Etkileşimli öğe örtüşmesi
      const overlaps: { a: string; b: string; ratio: number }[] = [];
      const limit = Math.min(interactiveEls.length, 80);
      for (let i = 0; i < limit && overlaps.length < 6; i++) {
        for (let j = i + 1; j < limit && overlaps.length < 6; j++) {
          const first = interactiveEls[i];
          const second = interactiveEls[j];
          if (first.el.contains(second.el) || second.el.contains(first.el)) continue;

          const xOverlap = Math.max(
            0,
            Math.min(first.rect.right, second.rect.right) - Math.max(first.rect.left, second.rect.left),
          );
          const yOverlap = Math.max(
            0,
            Math.min(first.rect.bottom, second.rect.bottom) - Math.max(first.rect.top, second.rect.top),
          );
          const overlapArea = xOverlap * yOverlap;
          if (overlapArea <= 0) continue;

          const minArea = Math.min(
            first.rect.width * first.rect.height,
            second.rect.width * second.rect.height,
          );
          const ratio = overlapArea / minArea;
          if (ratio > 0.25) {
            overlaps.push({ a: first.selector, b: second.selector, ratio: Number(ratio.toFixed(2)) });
          }
        }
      }

      return {
        vw,
        scrollWidth,
        hasOverflow,
        overflowSelectors,
        offscreenSelectors,
        smallTouchTargets,
        smallFonts,
        overlaps,
      };
    }, vp.isTouch);

    const vpFindings: AuditFinding[] = [];
    const highlightSelectors: string[] = [];

    if (analysis.hasOverflow) {
      const cat = vp.name === 'mobile' ? 'MOBILE' : 'VISUAL';
      highlightSelectors.push(...analysis.overflowSelectors);
      vpFindings.push({
        category: cat,
        severity: vp.name === 'mobile' ? 'HIGH' : 'MEDIUM',
        title: `Yatay taşma (overflow) — ${vp.label}`,
        description: `Sayfa genişliği (${analysis.scrollWidth}px) ekran genişliğini (${analysis.vw}px) aşıyor.`,
        recommendation:
          'Sabit genişlikli (px) blokları max-width: 100% veya esnek düzen (Flex/Grid) ile değiştirin; taşan öğelerde overflow kontrolü yapın.',
        selector: analysis.overflowSelectors[0],
        evidence: [
          {
            type: 'DOM',
            data: {
              viewport: vp.name,
              viewportWidth: analysis.vw,
              scrollWidth: analysis.scrollWidth,
              overflowSelectors: analysis.overflowSelectors,
            },
          },
        ],
      });
    }

    if (analysis.offscreenSelectors.length > 0) {
      highlightSelectors.push(...analysis.offscreenSelectors);
      vpFindings.push({
        category: vp.name === 'mobile' ? 'MOBILE' : 'VISUAL',
        severity: 'MEDIUM',
        title: `Ekran dışında kalan öğeler — ${vp.label}`,
        description: `${analysis.offscreenSelectors.length} öğe yatay görünüm alanının tamamen dışında konumlanıyor.`,
        recommendation:
          'Negatif kenar boşlukları (margin) veya sabit konumlandırma (position: absolute/fixed) değerlerini responsive kırılım noktalarına göre düzenleyin.',
        selector: analysis.offscreenSelectors[0],
        evidence: [{ type: 'DOM', data: { viewport: vp.name, selectors: analysis.offscreenSelectors } }],
      });
    }

    if (analysis.overlaps.length > 0) {
      highlightSelectors.push(...analysis.overlaps.flatMap((o) => [o.a, o.b]));
      vpFindings.push({
        category: 'VISUAL',
        severity: 'HIGH',
        title: `Etkileşimli öğe örtüşmesi — ${vp.label}`,
        description: `${analysis.overlaps.length} çift etkileşimli öğe (bağlantı/düğme/giriş) üst üste biniyor.`,
        recommendation:
          'Örtüşen öğelerin z-index, konumlandırma (position) ve dış boşluk (margin/gap) ayarlarını düzeltin.',
        selector: analysis.overlaps[0].a,
        evidence: [{ type: 'DOM', data: { viewport: vp.name, overlaps: analysis.overlaps } }],
      });
    }

    if (analysis.smallTouchTargets.length > 0) {
      highlightSelectors.push(...analysis.smallTouchTargets.map((t) => t.selector));
      vpFindings.push({
        category: 'MOBILE',
        severity: 'MEDIUM',
        title: `Küçük dokunma hedefleri (${analysis.smallTouchTargets.length} adet) — ${vp.label}`,
        description: `${analysis.smallTouchTargets.length} etkileşimli öğe önerilen 44×44 px dokunma boyutunun altında.`,
        recommendation:
          'Mobil kullanılabilirlik için düğme ve bağlantıların tıklanabilir alanını en az 44×44 px (padding veya min-height/min-width ile) yapın.',
        selector: analysis.smallTouchTargets[0].selector,
        evidence: [{ type: 'DOM', data: { viewport: vp.name, targets: analysis.smallTouchTargets } }],
      });
    }

    if (analysis.smallFonts.length > 0) {
      highlightSelectors.push(...analysis.smallFonts.map((f) => f.selector));
      vpFindings.push({
        category: vp.name === 'mobile' ? 'MOBILE' : 'VISUAL',
        severity: 'LOW',
        title: `Okunamayan küçük yazı boyutu (< 12 px) — ${vp.label}`,
        description: `${analysis.smallFonts.length} metin öğesi 12 px altında (en küçük: ${Math.min(...analysis.smallFonts.map((f) => f.fontSize))} px).`,
        recommendation:
          'Okunabilirlik için gövde metinlerinde en az 14–16 px, ikincil metinlerde en az 12 px yazı boyutu kullanın.',
        selector: analysis.smallFonts[0].selector,
        evidence: [{ type: 'DOM', data: { viewport: vp.name, smallFonts: analysis.smallFonts } }],
      });
    }

    // Hatalı öğeleri işaretlenmiş ekran görüntüsü ile belgele
    if (vpFindings.length > 0 && opts.screenshotDir && opts.filePrefix && highlightSelectors.length > 0) {
      const hlPath = join(opts.screenshotDir, `${opts.filePrefix}-${vp.name}-highlight.png`);
      const saved = await captureHighlightedScreenshot(page, highlightSelectors, hlPath);
      if (saved) {
        for (const f of vpFindings) {
          f.evidence = [...(f.evidence ?? []), { type: 'SCREENSHOT', path: saved }];
        }
      }
    }

    findings.push(...vpFindings);
  }

  // Masaüstü boyutuna geri dön
  await page.setViewportSize({ width: 1440, height: 900 });

  return { findings, screenshots };
}
