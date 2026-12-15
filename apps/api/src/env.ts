import { config } from 'dotenv';
import { resolve } from 'node:path';

// Kök dizindeki .env dosyasını yükle (apps/api/src|dist -> ../../../.env)
config({ path: resolve(__dirname, '../../../.env') });

export const env = {
  port: Number(process.env.API_PORT ?? 4000),
  webUrl: process.env.WEB_URL ?? 'http://localhost:3000',
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
  },
};
