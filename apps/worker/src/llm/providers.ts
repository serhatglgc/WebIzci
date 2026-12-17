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

/** Google Gemini yerel REST API sağlayıcısı (AIza... anahtarları için) */
export class GeminiProvider implements LlmProvider {
  readonly name = 'gemini';
  private consecutiveFailures = 0;
  private circuitOpenUntil = 0;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey) && Date.now() >= this.circuitOpenUntil;
  }

  private async call(
    messages: LlmMessage[],
    opts?: LlmCompletionOptions,
    jsonMode = false,
  ): Promise<string> {
    // Devre kesici: ardışık 2 başarısızlıkta 60 sn boyunca hızlı yedek motora geç
    if (Date.now() < this.circuitOpenUntil) {
      throw new Error('Gemini devre kesici aktif (geçici yoğunluk)');
    }

    const systemText = messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n');
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const modelName = this.model.replace(/^models\//, '');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: opts?.temperature ?? (jsonMode ? 0.2 : 0.3),
        maxOutputTokens: opts?.maxTokens ?? 700,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    };
    if (systemText) {
      body.systemInstruction = { parts: [{ text: systemText }] };
    }

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(opts?.timeoutMs ?? 8_000),
      });
      if (res.ok) {
        this.consecutiveFailures = 0;
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      }
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= 2) {
        this.circuitOpenUntil = Date.now() + 60_000;
      }
      throw new Error(`Gemini API hatası: HTTP ${res.status}`);
    } catch (err) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= 2) {
        this.circuitOpenUntil = Date.now() + 60_000;
      }
      throw err;
    }
  }

  async generateText(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<string> {
    return this.call(messages, opts, false);
  }

  async generateJson<T>(messages: LlmMessage[], opts?: LlmCompletionOptions): Promise<T | null> {
    const text = await this.call(messages, opts, true);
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
    if (
      cfg.llmApiKey.startsWith('AIza') ||
      cfg.llmApiBaseUrl.includes('generativelanguage.googleapis.com')
    ) {
      return new GeminiProvider(cfg.llmApiKey, cfg.llmApiModel);
    }
    return new OpenAICompatibleProvider(cfg.llmApiBaseUrl, cfg.llmApiKey, cfg.llmApiModel);
  }
  const ollama = new OllamaProvider(cfg.ollamaUrl, cfg.ollamaModel);
  if (await ollama.isAvailable()) {
    return ollama;
  }
  return new NullLlmProvider();
}
