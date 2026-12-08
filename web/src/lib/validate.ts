import { toNumber } from './format'

/** Batas wajar per porsi; sama dengan versi AdonisJS (app/validators/evaluation.ts). */
export const LIMITS = {
  kalori: { label: 'Kalori', min: 1, max: 3000 },
  protein: { label: 'Protein', min: 0, max: 300 },
  lemak: { label: 'Lemak', min: 0, max: 300 },
  serat: { label: 'Serat', min: 0, max: 100 },
}

export type Errors = Record<string, string>

/** Periksa satu angka; kembalikan pesan galat berbahasa Indonesia atau null. */
export function checkNumber(value: unknown, label: string, min: number, max: number): string | null {
  if (String(value ?? '').trim() === '') return `${label} wajib diisi.`
  const n = toNumber(value)
  if (!Number.isFinite(n)) return `${label} harus berupa angka.`
  if (n < min) return `${label} minimal ${min}.`
  if (n > max) return `${label} maksimal ${max}.`
  return null
}

/** Validasi 4 kandungan gizi (mode isi manual). */
export function validateNutrition(values: Record<string, unknown>): Errors {
  const errors: Errors = {}
  for (const [key, rule] of Object.entries(LIMITS)) {
    const msg = checkNumber(values[key], rule.label, rule.min, rule.max)
    if (msg) errors[key] = msg
  }
  return errors
}
