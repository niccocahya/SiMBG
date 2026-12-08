#!/bin/sh
# Dijalankan setiap kali server (re)start di hosting (Render/Railway/Docker).
set -e

# APP_URL: kalau tidak diisi, pakai alamat yang diberikan Render otomatis
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost:${PORT:-3333}}}"

# Buat/perbarui tabel. Aman diulang: migrasi yang sudah jalan dilewati.
node ace migration:run --force

# Isi data awal (Default PRD, bahan TKPI, menu uji). Aman diulang:
# seeder hanya mengisi tabel yang masih kosong.
node ace db:seed

exec node bin/server.js
