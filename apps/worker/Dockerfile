FROM mcr.microsoft.com/playwright:v1.55.0-noble
WORKDIR /app
COPY package*.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/db/package.json packages/db/
COPY packages/db/prisma packages/db/prisma
COPY apps/worker/package.json apps/worker/
RUN npm ci --workspace=@webizci/shared --workspace=@webizci/db --workspace=@webizci/worker --include-workspace-root
RUN npx playwright install chromium
COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/worker apps/worker
RUN npm run build -w @webizci/shared -w @webizci/db -w @webizci/worker
ENV NODE_ENV=production
CMD ["node", "apps/worker/dist/main.js"]
