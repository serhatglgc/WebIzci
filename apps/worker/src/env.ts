import { config } from 'dotenv';
import { resolve } from 'node:path';

// Kök dizindeki .env dosyasını yükle (apps/worker/src|dist -> ../../../.env)
config({ path: resolve(__dirname, '../../../.env') });

export const env = {
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
  },
  concurrency: Number(process.env.WORKER_CONCURRENCY ?? 2),
  crawlDelayMs: Number(process.env.CRAWL_DELAY_MS ?? 500),
  crawlTimeoutMs: Number(process.env.CRAWL_TIMEOUT_MS ?? 30_000),
  userAgent: process.env.CRAWL_USER_AGENT ?? 'WebIzciBot/0.1',
  ollamaUrl: process.env.OLLAMA_URL ?? 'http://localhost:11434',
  ollamaModel: process.env.OLLAMA_MODEL ?? 'llama3.1',
  llmApiKey: process.env.LLM_API_KEY ?? '',
  llmApiBaseUrl: process.env.LLM_API_BASE_URL ?? 'https://api.openai.com/v1',
  llmApiModel: process.env.LLM_API_MODEL ?? 'gpt-4o-mini',
  allowDestructive: process.env.ALLOW_DESTRUCTIVE === 'true',
};
