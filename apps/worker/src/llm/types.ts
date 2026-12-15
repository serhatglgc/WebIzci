export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmCompletionOptions {
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface LlmProvider {
  readonly name: string;
  isAvailable(): Promise<boolean>;
  generateText(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<string>;
  generateJson<T>(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<T | null>;
}
