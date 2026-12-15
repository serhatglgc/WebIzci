# Webİzci

**Yapay Zekâ Destekli Otonom Web Kalite ve Hata Denetim Sistemi** — Bitirme Projesi

Kullanıcı yalnızca bir URL girer; sistem siteyi gezer, hataları bulur ve kanıtlarıyla raporlar.
Görev planı için bkz. [GOREVLER.md](GOREVLER.md).

## Proje yapısı

```
apps/
  web/      Next.js + TypeScript + Tailwind CSS + shadcn/ui (panel)      :3000
  api/      NestJS REST API + SSE canlı ilerleme                         :4000
  worker/   BullMQ işçisi + Playwright tarayıcı (crawler, denetimler)
packages/
  shared/   Ortak tipler (API ↔ worker ↔ web)
  db/       Prisma şeması ve istemcisi (PostgreSQL)
docker-compose.yml   PostgreSQL, Redis, Ollama (opsiyonel)
```

```
[Web] --POST /scans--> [API] --iş--> [Redis/BullMQ] --> [Worker + Playwright]
  ^                       |                                   |
  +------ SSE ilerleme ---+<-------- job.updateProgress ------+
                          +------------- PostgreSQL <----------+
```

## Gereksinimler

- Node.js 20+
- Docker Desktop (PostgreSQL ve Redis için) — veya yerel kurulu PostgreSQL + Redis
- (Opsiyonel) Ollama

## Kurulum

```powershell
copy .env.example .env
npm install
npm run browsers -w @webizci/worker   # Playwright Chromium indir
npm run infra:up                      # PostgreSQL + Redis (Docker)
npm run db:migrate                    # Veritabanı tablolarını oluştur
npm run build:packages                # shared + db paketlerini derle
```

## Çalıştırma

```powershell
npm run dev          # api + worker + web birlikte
```

Ardından http://localhost:3000 adresini açın.

Ayrı ayrı: `npm run dev:api`, `npm run dev:worker`, `npm run dev:web`

## API

| Yöntem | Yol | Açıklama |
|--------|-----|----------|
| POST | `/scans` | `{ url, maxPages?, maxDepth? }` ile tarama başlatır |
| GET | `/scans` | Son 20 tarama |
| GET | `/scans/:id` | Tarama detayı (sayfalar, bulgular) |
| GET | `/scans/:id/events` | SSE canlı ilerleme akışı |
| GET | `/health` | Sağlık kontrolü |

## Yapay zekâ (opsiyonel)

```powershell
docker compose --profile ai up -d
docker compose exec ollama ollama pull llama3.1
```
