import type { LlmCompletionOptions, LlmMessage, LlmProvider } from './types';

function extractJson<T>(raw: string): T | null {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}

/** Yerel Ollama sunucusu üzerinden LLM sağlayıcısı */
export class OllamaProvider implements LlmProvider {
  readonly name = 'ollama';
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
  ) {}

  async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(2_500),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async generateText(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream: false,
        options: { temperature: opts?.temperature ?? 0.3 },
      }),
      signal: AbortSignal.timeout(opts?.timeoutMs ?? 25_000),
    });
    if (!res.ok) throw new Error(`Ollama hatası: HTTP ${res.status}`);
    const data = (await res.json()) as { message?: { content?: string } };
    return data.message?.content ?? '';
  }

  async generateJson<T>(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<T | null> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages,
        format: 'json',
        stream: false,
        options: { temperature: opts?.temperature ?? 0.2 },
      }),
      signal: AbortSignal.timeout(opts?.timeoutMs ?? 25_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { message?: { content?: string } };
    return extractJson<T>(data.message?.content ?? '');
  }
}

/** OpenAI uyumlu harici API sağlayıcısı (OpenAI, Groq, OpenRouter vb.) */
export class OpenAICompatibleProvider implements LlmProvider {
  readonly name = 'openai-compatible';
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey);
  }

  async generateText(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: opts?.temperature ?? 0.3,
        max_tokens: opts?.maxTokens ?? 600,
      }),
      signal: AbortSignal.timeout(opts?.timeoutMs ?? 25_000),
    });
    if (!res.ok) throw new Error(`LLM API hatası: HTTP ${res.status}`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content ?? '';
  }

  async generateJson<T>(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<T | null> {
    const text = await this.generateText(messages, opts);
    return extractJson<T>(text);
  }
}

/** LLM sunucusu erişilemediğinde kural tabanlı kararlara izin veren boş sağlayıcı */
export class NullLlmProvider implements LlmProvider {
  readonly name = 'heuristic-fallback';
  async isAvailable(): Promise<boolean> {
    return false;
  }
  async generateText(): Promise<string> {
    return '';
  }
  async generateJson<T>(): Promise<T | null> {
    return null;
  }
}

export async function createLlmProvider(cfg: {
  ollamaUrl: string;
  ollamaModel: string;
  llmApiKey: string;
  llmApiBaseUrl: string;
  llmApiModel: string;
}): Promise<LlmProvider> {
  if (cfg.llmApiKey) {
    return new OpenAICompatibleProvider(cfg.llmApiBaseUrl, cfg.llmApiKey, cfg.llmApiModel);
  }
  const ollama = new OllamaProvider(cfg.ollamaUrl, cfg.ollamaModel);
  if (await ollama.isAvailable()) {
    return ollama;
  }
  return new NullLlmProvider();
}
