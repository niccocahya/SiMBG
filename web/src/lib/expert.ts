/**
 * UJI KESESUAIAN DENGAN PAKAR (metrik PRD: ≥ 80% sama)
 *   kesesuaian = menu yang kategorinya sama ÷ semua menu uji × 100
 *   confusion[kategori pakar][kategori sistem] = jumlah menu
 * Sama dengan app/services/expert_agreement_service.ts di versi AdonisJS.
 */
import { compute, type CategoryKey, type FuzzyConfig } from './engine'
import type { ExpertCase } from './types'

export interface ExpertRow {
  case: ExpertCase
  score: number | null
  systemCategory: CategoryKey | null
  match: boolean
  error?: string
}

export function measureAgreement(config: FuzzyConfig, cases: ExpertCase[]) {
  const categories = config.categories.map(({ key, label }) => ({ key, label }))
  const confusion: Record<string, Record<string, number>> = Object.fromEntries(
    categories.map((a) => [a.key, Object.fromEntries(categories.map((b) => [b.key, 0]))])
  )

  const rows: ExpertRow[] = cases.map((c) => {
    try {
      const values = { kalori: c.kalori, protein: c.protein, lemak: c.lemak, serat: c.serat }
      const { result } = compute(config, c.groupCode, c.sex, values)
      if (confusion[c.expertCategory]) confusion[c.expertCategory][result.category]++
      return { case: c, score: result.score, systemCategory: result.category, match: result.category === c.expertCategory }
    } catch (error) {
      return { case: c, score: null, systemCategory: null, match: false, error: (error as Error).message }
    }
  })

  const matches = rows.filter((r) => r.match).length
  return { rows, total: rows.length, matches, percent: rows.length ? (matches / rows.length) * 100 : 0, confusion, categories }
}
