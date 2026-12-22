# Versi gambar harus sama dengan versi playwright di package.json: browsernya sudah ada di dalamnya.
FROM mcr.microsoft.com/playwright:v1.63.0-noble
WORKDIR /app
ENV NODE_ENV=production CHROMIUM_SANDBOX=0
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY shared ./shared
USER pwuser
CMD ["node", "server/index.ts"]
