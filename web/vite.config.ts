import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Aplikasi ini memakai file dari luar folder web/:
//   ../app/fuzzy       → mesin Fuzzy Sugeno (sama dengan versi AdonisJS)
//   ../resources/css   → tampilan
//   ../database/data   → data awal (TKPI, menu uji)
export default defineConfig({
  plugins: [react()],
  // Pakai tsconfig milik web/ untuk SEMUA file, termasuk ../app/fuzzy.
  // Tanpa ini Vite membaca ../tsconfig.json (AdonisJS) yang butuh paket
  // @adonisjs/tsconfig — paket itu tidak ter-install di Vercel.
  tsconfig: './tsconfig.json',
  server: {
    fs: { allow: ['..'] },
  },
})
