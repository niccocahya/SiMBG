import { formatNumber, type FuzzyConfig, type VariableKey } from './engine'

/** Angka gaya Indonesia, aman untuk nilai kosong. */
export const fmt = (n: number | null | undefined, digits = 2) =>
  n === null || n === undefined || !Number.isFinite(n) ? '–' : formatNumber(n, digits)

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export const sexLabel = (sex: string) => (sex === 'L' ? 'Laki-laki' : sex === 'P' ? 'Perempuan' : 'Rata-rata L/P')

export const NUTRIENT_META = [
  { key: 'kalori', label: 'Kalori', unit: 'kkal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'lemak', label: 'Lemak', unit: 'g' },
  { key: 'serat', label: 'Serat', unit: 'g' },
] as const

export const DAY_NAMES = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

export const setLabel = (config: FuzzyConfig, variable: VariableKey, key: string) =>
  config.variables[variable]?.sets.find((s) => s.key === key)?.label ?? key

/** Kondisi aturan dalam kalimat, misalnya "Kalori Cukup ∧ Protein Kurang". */
export const ruleLabel = (config: FuzzyConfig, when: Partial<Record<VariableKey, string>>) =>
  Object.entries(when)
    .map(([v, k]) => `${config.variables[v as VariableKey]?.label ?? v} ${setLabel(config, v as VariableKey, k!)}`)
    .join(' ∧ ')

/** Unduh teks sebagai file (CSV, JSON). */
export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** "12,5" atau "12.5" → 12.5; kosong/tidak valid → NaN. */
export const toNumber = (value: unknown) => {
  if (typeof value === 'number') return value
  const text = String(value ?? '').trim().replace(',', '.')
  return text === '' ? NaN : Number(text)
}
