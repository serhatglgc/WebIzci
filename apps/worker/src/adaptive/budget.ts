export interface AdaptiveBudget {
  maxSteps: number;
  maxDurationMs: number;
  maxLlmCalls: number;
  maxIterations: number;
}

export const DEFAULT_ADAPTIVE_BUDGET: AdaptiveBudget = {
  maxSteps: 30,
  maxDurationMs: 60_000,
  maxLlmCalls: 8,
  maxIterations: 4,
};

export interface BudgetUsage {
  stepsUsed: number;
  llmCallsUsed: number;
  iterationsUsed: number;
  elapsedMs: number;
  exhaustedReason: string | null;
}

/**
 * Adaptif test döngüsünün adım, süre, yineleme ve LLM çağrı bütçelerini denetler.
 */
export class BudgetTracker {
  private readonly startedAt = Date.now();
  private stepsUsed = 0;
  private llmCallsUsed = 0;
  private iterationsUsed = 0;

  constructor(private readonly budget: AdaptiveBudget) {}

  get elapsedMs(): number {
    return Date.now() - this.startedAt;
  }

  canRunStep(): boolean {
    return this.stepsUsed < this.budget.maxSteps && this.elapsedMs < this.budget.maxDurationMs;
  }

  canCallLlm(): boolean {
    return this.llmCallsUsed < this.budget.maxLlmCalls && this.elapsedMs < this.budget.maxDurationMs;
  }

  canIterate(): boolean {
    return (
      this.iterationsUsed < this.budget.maxIterations &&
      this.canRunStep()
    );
  }

  consumeStep(count = 1) {
    this.stepsUsed += count;
  }

  consumeLlmCall() {
    this.llmCallsUsed++;
  }

  consumeIteration() {
    this.iterationsUsed++;
  }

  getUsage(): BudgetUsage {
    let exhaustedReason: string | null = null;
    if (this.elapsedMs >= this.budget.maxDurationMs) exhaustedReason = 'süre limiti';
    else if (this.stepsUsed >= this.budget.maxSteps) exhaustedReason = 'adım limiti';
    else if (this.iterationsUsed >= this.budget.maxIterations) exhaustedReason = 'tur limiti';

    return {
      stepsUsed: this.stepsUsed,
      llmCallsUsed: this.llmCallsUsed,
      iterationsUsed: this.iterationsUsed,
      elapsedMs: this.elapsedMs,
      exhaustedReason,
    };
  }
}
