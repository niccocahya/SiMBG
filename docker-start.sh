#!/bin/sh
# Dijalankan setiap kali server (re)start di Railway.
set -e

# Buat/perbarui tabel. Aman diulang: migrasi yang sudah jalan dilewati.
node ace migration:run --force

# Isi data awal (Default PRD, bahan TKPI, menu uji). Aman diulang:
# seeder hanya mengisi tabel yang masih kosong.
node ace db:seed

exec node bin/server.js
