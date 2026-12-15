import type { AuditFinding } from '../audits';
import type { LlmProvider } from '../llm';
import {
  checkActionSafety,
  PERSONA_PROFILES,
  type AgentAction,
  type PageStateSummary,
  type PersonaId,
} from '../personas';
import type { BudgetTracker } from './budget';

export interface TestScenario {
  id: string;
  title: string;
  targetUrl: string;
  personaId: PersonaId;
  rationale: string;
  steps: AgentAction[];
  source: 'llm' | 'heuristic';
}

interface RawLlmScenario {
  title?: string;
  rationale?: string;
  steps?: { type?: string; elementIndex?: number; text?: string; deltaY?: number }[];
}

function sanitizeSteps(rawSteps: RawLlmScenario['steps'], maxIndex: number): AgentAction[] {
  if (!Array.isArray(rawSteps)) return [];
  const actions: AgentAction[] = [];

  for (const s of rawSteps.slice(0, 6)) {
    if (!s || typeof s.type !== 'string') continue;
    if (
      (s.type === 'click' || s.type === 'dblclick') &&
      typeof s.elementIndex === 'number' &&
      s.elementIndex >= 0 &&
      s.elementIndex < maxIndex
    ) {
      actions.push({ type: s.type, elementIndex: s.elementIndex });
    } else if (
      s.type === 'type' &&
      typeof s.elementIndex === 'number' &&
      s.elementIndex >= 0 &&
      s.elementIndex < maxIndex &&
      typeof s.text === 'string'
    ) {
      actions.push({ type: 'type', elementIndex: s.elementIndex, text: s.text.slice(0, 100) });
    } else if (s.type === 'scroll') {
      actions.push({ type: 'scroll', deltaY: Number(s.deltaY ?? 400) });
    } else if (s.type === 'tab' || s.type === 'enter' || s.type === 'back') {
      actions.push({ type: s.type });
    }
  }
  return actions;
}

/**
 * Sayfa yapısına ve önceki bulgulara göre LLM ile adaptif test senaryoları üretir.
 * LLM kapalıysa veya bütçe dolduysa sayfa öğelerine göre kural tabanlı senaryolar üretir.
 */
export async function generateAdaptiveScenarios(opts: {
  llm: LlmProvider;
  state: PageStateSummary;
  personaId: PersonaId;
  existingFindings: AuditFinding[];
  budget: BudgetTracker;
  allowDestructive?: boolean;
}): Promise<TestScenario[]> {
  const { llm, state, personaId, existingFindings, budget, allowDestructive = false } = opts;
  const profile = PERSONA_PROFILES[personaId];

  // 1. LLM ile senaryo üretimi (bütçe ve erişilebilirlik uygunsa)
  if (llm.name !== 'heuristic-fallback' && budget.canCallLlm()) {
    budget.consumeLlmCall();
    try {
      const compactElements = state.elements.slice(0, 20).map((e) => ({
        i: e.index,
        tag: e.tag,
        type: e.type,
        text: e.text,
        href: e.href,
      }));
      const priorSummary = existingFindings.slice(0, 6).map((f) => `${f.category}:${f.title}`);

      const res = await llm.generateJson<{ scenarios?: RawLlmScenario[] }>([
        {
          role: 'system',
          content:
            `Sen uzman bir QA mühendisisin. "${profile.name}" (${profile.description}) profili için ` +
            'verilen sayfa yapısına ve önceki bulgulara göre en fazla 2 kısa test senaryosu üret. ' +
            'Sadece geçerli JSON döndür: {"scenarios":[{"title":string,"rationale":string,"steps":[{"type":"click"|"dblclick"|"type"|"scroll"|"tab"|"enter"|"back","elementIndex":number,"text":string}]}]}',
        },
        {
          role: 'user',
          content: JSON.stringify({
            url: state.url,
            title: state.title,
            previousFindings: priorSummary,
            elements: compactElements,
          }),
        },
      ]);

      const parsed: TestScenario[] = [];
      for (const [idx, s] of (res?.scenarios ?? []).slice(0, 2).entries()) {
        const steps = sanitizeSteps(s.steps, state.elements.length);
        if (steps.length > 0) {
          parsed.push({
            id: `llm-${personaId}-${Date.now()}-${idx}`,
            title: s.title ?? `Yapay Zekâ Senaryosu #${idx + 1}`,
            targetUrl: state.url,
            personaId,
            rationale: s.rationale ?? 'Sayfa yapısına göre yapay zekâ tarafından planlandı.',
            steps,
            source: 'llm',
          });
        }
      }
      if (parsed.length > 0) return parsed;
    } catch {
      // LLM hatasında kural tabanlı senaryo üretecine düş
    }
  }

  // 2. Sayfa yapısına dayalı kural tabanlı (deterministik) adaptif senaryo üreteci
  const safe = state.elements.filter(
    (el) => !el.disabled && checkActionSafety(el, allowDestructive).allowed,
  );
  const scenarios: TestScenario[] = [];

  const inputs = safe.filter(
    (el) =>
      (el.tag === 'input' && !['submit', 'button', 'hidden', 'checkbox', 'radio'].includes(el.type ?? '')) ||
      el.tag === 'textarea',
  );
  const submitBtn = safe.find((el) => el.tag === 'button' || el.type === 'submit' || el.role === 'button');

  // Senaryo A: Form sınır/hatalı giriş testi
  if (inputs.length > 0 && submitBtn) {
    const steps: AgentAction[] = inputs.slice(0, 3).map((inp) => ({
      type: 'type',
      elementIndex: inp.index,
      text: inp.type === 'email' ? 'hatali_eposta' : inp.type === 'number' ? '-999' : '<script>x</script>',
    }));
    steps.push({ type: 'click', elementIndex: submitBtn.index });
    scenarios.push({
      id: `heur-form-${personaId}-${Date.now()}`,
      title: 'Form sınır değeri ve geçersiz girdi sınaması',
      targetUrl: state.url,
      personaId,
      rationale: 'Sayfada tespit edilen form alanları hatalı/sınır girdilerle test edilir.',
      steps,
      source: 'heuristic',
    });
  }

  // Senaryo B: Profil odaklı etkileşim testi
  if (personaId === 'keyboard') {
    scenarios.push({
      id: `heur-kbd-${Date.now()}`,
      title: 'Klavye odak sırası ve Enter etkileşim sınaması',
      targetUrl: state.url,
      personaId,
      rationale: 'Klavye ile erişilebilirlik ve odak geçişleri doğrulanır.',
      steps: [{ type: 'tab' }, { type: 'tab' }, { type: 'tab' }, { type: 'enter' }],
      source: 'heuristic',
    });
  } else if (submitBtn && scenarios.length === 0) {
    scenarios.push({
      id: `heur-btn-${personaId}-${Date.now()}`,
      title: 'Hızlı çift tıklama ve tepki sınaması',
      targetUrl: state.url,
      personaId,
      rationale: 'Düğme etkileşiminin çift tıklama ve hızlı işlemlere dayanıklılığı ölçülür.',
      steps: [{ type: 'dblclick', elementIndex: submitBtn.index }, { type: 'scroll', deltaY: 350 }],
      source: 'heuristic',
    });
  } else if (scenarios.length === 0) {
    const link = safe.find((el) => el.tag === 'a');
    if (link) {
      scenarios.push({
        id: `heur-nav-${personaId}-${Date.now()}`,
        title: 'Bağlantı geçişi ve geri dönüş sınaması',
        targetUrl: state.url,
        personaId,
        rationale: 'Sayfa geçişi ve tarayıcı geçmişi kararlılığı kontrol edilir.',
        steps: [{ type: 'click', elementIndex: link.index }, { type: 'back' }],
        source: 'heuristic',
      });
    }
  }

  return scenarios;
}
