# Image produksi SI-MBG (dipakai otomatis oleh Railway).
#
# Tahap 1 (build): pasang semua dependensi, lalu `node ace build` menghasilkan
#                  folder build/ berisi JavaScript + aset Vite.
# Tahap 2 (run):   hanya isi build/ + dependensi produksi, jadi image kecil.
#
# Basis data SQLite disimpan di /app/tmp. Di Railway, pasang Volume ke path
# /app/tmp supaya data tidak hilang saat redeploy.

FROM node:24-alpine AS build
WORKDIR /src
# .npmrc berisi ignore-scripts=true: better-sqlite3 memakai binary prebuilt
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
# codegen: buat ulang tipe rute (.adonisjs/) yang biasanya dibuat oleh dev server.
# Perintah ini menyalakan aplikasi sebentar, jadi perlu env sementara. Nilai di
# bawah HANYA untuk tahap build; APP_KEY asli diisi di Railway (Variables).
RUN NODE_ENV=development PORT=3333 HOST=0.0.0.0 LOG_LEVEL=info \
    APP_KEY=build-only-placeholder-key-000000 APP_URL=http://localhost:3333 \
    SESSION_DRIVER=memory node ace codegen \
 && node ace build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3333 \
    LOG_LEVEL=info \
    SESSION_DRIVER=cookie \
    DB_FILE=db.sqlite3 \
    LIMITER_STORE=memory
COPY --from=build /src/build ./
RUN npm ci --omit=dev && mkdir -p tmp
COPY docker-start.sh ./
EXPOSE 3333
CMD ["sh", "docker-start.sh"]
