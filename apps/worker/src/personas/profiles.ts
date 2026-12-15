import type { AgentAction } from './actions';
import type { PageStateSummary } from './page-state';
import { checkActionSafety } from './safety';

export type PersonaId =
  | 'novice'
  | 'impatient'
  | 'careless'
  | 'mobile'
  | 'keyboard'
  | 'slow_network';

export interface PersonaProfile {
  id: PersonaId;
  name: string;
  description: string;
  viewport: { width: number; height: number };
  hasTouch: boolean;
  isMobile: boolean;
  maxSteps: number;
  actionTimeoutMs: number;
  stepDelayMs: number;
  networkThrottle?: {
    latency: number;
    downloadThroughput: number;
    uploadThroughput: number;
  };
  systemPrompt: string;
  /** LLM erişilemediğinde veya geçersiz yanıt verdiğinde profilin varsayılan eylem politikası */
  chooseHeuristicAction: (
    state: PageStateSummary,
    step: number,
    usedSelectors: Set<string>,
    allowDestructive: boolean,
  ) => AgentAction;
}

function pickSafeElements(state: PageStateSummary, allowDestructive: boolean) {
  return state.elements.filter(
    (el) => !el.disabled && checkActionSafety(el, allowDestructive).allowed,
  );
}

export const PERSONA_PROFILES: Record<PersonaId, PersonaProfile> = {
  novice: {
    id: 'novice',
    name: 'Acemi Kullanıcı',
    description: 'Siteyi tanımayan, rastgele bağlantılara ve düğmelere tıklayarak keşfeden kullanıcı.',
    viewport: { width: 1366, height: 768 },
    hasTouch: false,
    isMobile: false,
    maxSteps: 8,
    actionTimeoutMs: 5_000,
    stepDelayMs: 300,
    systemPrompt:
      'Sen web sitesini ilk kez kullanan acemi bir kullanıcısın. Farklı bağlantılara, menülere ve düğmelere tıklayarak keşfet; beklenmedik yolları dene.',
    chooseHeuristicAction(state, step, used, allowDestructive) {
      const safe = pickSafeElements(state, allowDestructive).filter(
        (el) => el.tag === 'a' || el.tag === 'button' || el.role === 'button',
      );
      const fresh = safe.filter((el) => !used.has(el.selector));
      const pool = fresh.length > 0 ? fresh : safe;
      if (pool.length === 0) return step % 2 === 0 ? { type: 'scroll', deltaY: 400 } : { type: 'done' };
      const pick = pool[(step * 3) % pool.length];
      used.add(pick.selector);
      return { type: 'click', elementIndex: pick.index };
    },
  },

  impatient: {
    id: 'impatient',
    name: 'Sabırsız Kullanıcı',
    description: 'Kısa bekleyen, düğmelere çift tıklayan ve hızlıca geri dönen kullanıcı.',
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
    maxSteps: 8,
    actionTimeoutMs: 2_500,
    stepDelayMs: 50,
    systemPrompt:
      'Sen çok sabırsız bir kullanıcısın. Beklemeden düğmelere çift tıkla, hızlıca kaydır ve sıkılınca geri dön.',
    chooseHeuristicAction(state, step, used, allowDestructive) {
      if (step > 0 && step % 3 === 0) return { type: 'back' };
      const buttons = pickSafeElements(state, allowDestructive).filter(
        (el) => el.tag === 'button' || el.type === 'submit' || el.role === 'button',
      );
      const links = pickSafeElements(state, allowDestructive).filter((el) => el.tag === 'a');
      const target =
        buttons.find((b) => !used.has(b.selector)) ??
        links.find((l) => !used.has(l.selector)) ??
        buttons[0] ??
        links[0];
      if (!target) return { type: 'scroll', deltaY: 600 };
      used.add(target.selector);
      return target.tag === 'button'
        ? { type: 'dblclick', elementIndex: target.index }
        : { type: 'click', elementIndex: target.index };
    },
  },

  careless: {
    id: 'careless',
    name: 'Dikkatsiz Kullanıcı',
    description: 'Formlara boş, eksik veya geçersiz veriler girip göndermeye çalışan kullanıcı.',
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
    maxSteps: 8,
    actionTimeoutMs: 5_000,
    stepDelayMs: 150,
    systemPrompt:
      'Sen dikkatsiz bir kullanıcısın. Form alanlarına boş veya geçersiz değerler (ör. geçersiz e-posta, özel karakterler) yazıp formu göndermeyi dene.',
    chooseHeuristicAction(state, step, used, allowDestructive) {
      const safe = pickSafeElements(state, allowDestructive);
      const inputs = safe.filter(
        (el) =>
          (el.tag === 'input' && !['submit', 'button', 'hidden', 'checkbox', 'radio'].includes(el.type ?? '')) ||
          el.tag === 'textarea',
      );
      const nextInput = inputs.find((el) => !used.has(`type:${el.selector}`));
      if (nextInput) {
        used.add(`type:${nextInput.selector}`);
        const badValue =
          nextInput.type === 'email'
            ? 'gecersiz-eposta'
            : nextInput.type === 'number'
              ? '-999999'
              : step % 2 === 0
                ? ''
                : '!@#$%<>';
        return { type: 'type', elementIndex: nextInput.index, text: badValue };
      }

      const submit = safe.find(
        (el) =>
          (el.tag === 'button' || el.type === 'submit') && !used.has(`submit:${el.selector}`),
      );
      if (submit) {
        used.add(`submit:${submit.selector}`);
        return { type: 'click', elementIndex: submit.index };
      }

      const link = safe.find((el) => el.tag === 'a' && !used.has(el.selector));
      if (link) {
        used.add(link.selector);
        return { type: 'click', elementIndex: link.index };
      }
      return { type: 'done', reason: 'Test edilecek form veya bağlantı kalmadı' };
    },
  },

  mobile: {
    id: 'mobile',
    name: 'Mobil Kullanıcı',
    description: 'Küçük dokunmatik ekranda kaydırarak ve dokunarak gezinen kullanıcı.',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    maxSteps: 7,
    actionTimeoutMs: 5_000,
    stepDelayMs: 250,
    systemPrompt:
      'Sen telefon kullanan bir mobil kullanıcısın. Küçük ekranda sayfayı kaydır, menüleri ve düğmeleri dene.',
    chooseHeuristicAction(state, step, used, allowDestructive) {
      if (step % 2 === 1) return { type: 'scroll', deltaY: 500 };
      const safe = pickSafeElements(state, allowDestructive).filter(
        (el) => el.tag === 'button' || el.tag === 'a',
      );
      const target = safe.find((el) => !used.has(el.selector));
      if (!target) return { type: 'done' };
      used.add(target.selector);
      return { type: 'click', elementIndex: target.index };
    },
  },

  keyboard: {
    id: 'keyboard',
    name: 'Klavye Kullanıcısı',
    description: 'Fare kullanmadan yalnızca Tab ve Enter tuşlarıyla gezinen, odak görünürlüğünü sınayan kullanıcı.',
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
    maxSteps: 10,
    actionTimeoutMs: 4_000,
    stepDelayMs: 120,
    systemPrompt:
      'Sen yalnızca klavye (Tab ve Enter) kullanan bir kullanıcısın. Tab ile öğeler arasında gezin ve güvenli öğelerde Enter kullan.',
    chooseHeuristicAction(_state, step) {
      if (step === 6) return { type: 'enter' };
      return { type: 'tab' };
    },
  },

  slow_network: {
    id: 'slow_network',
    name: 'Yavaş Bağlantı Kullanıcısı',
    description: 'Düşük bant genişliği ve yüksek gecikmeli (3G) ağda siteyi kullanan kullanıcı.',
    viewport: { width: 1280, height: 800 },
    hasTouch: false,
    isMobile: false,
    maxSteps: 6,
    actionTimeoutMs: 8_000,
    stepDelayMs: 300,
    networkThrottle: {
      latency: 400,
      downloadThroughput: (500 * 1024) / 8, // 500 kbps
      uploadThroughput: (250 * 1024) / 8, // 250 kbps
    },
    systemPrompt:
      'Sen yavaş internet bağlantısına (3G) sahip bir kullanıcısın. Sayfaları gez, içeriklerin yüklenmesini ve etkileşim tepkilerini test et.',
    chooseHeuristicAction(state, step, used, allowDestructive) {
      const safe = pickSafeElements(state, allowDestructive).filter(
        (el) => el.tag === 'a' || el.tag === 'button',
      );
      const target = safe.find((el) => !used.has(el.selector));
      if (!target) return step === 0 ? { type: 'wait', ms: 500 } : { type: 'done' };
      used.add(target.selector);
      return { type: 'click', elementIndex: target.index };
    },
  },
};

export const ALL_PERSONA_IDS: PersonaId[] = [
  'novice',
  'impatient',
  'careless',
  'mobile',
  'keyboard',
  'slow_network',
];
