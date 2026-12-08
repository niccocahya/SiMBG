import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Aplikasi ini memakai file dari luar folder web/:
//   ../app/fuzzy       → mesin Fuzzy Sugeno (sama dengan versi AdonisJS)
//   ../resources/css   → tampilan
//   ../database/data   → data awal (TKPI, menu uji)
export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: ['..'] },
  },
})
