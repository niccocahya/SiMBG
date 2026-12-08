/**
 * Penghubung ke mesin fuzzy dan utilitas CSV milik versi AdonisJS.
 * Mesinnya TIDAK disalin: file yang sama (../app/fuzzy) dipakai kedua versi,
 * jadi rumus dan aturan selalu identik.
 */
export * from '../../../app/fuzzy/index.ts'
export { toCsv, parseCsv, parseDecimal } from '../../../app/services/csv.ts'

import {
  evaluate,
  findGroup,
  portionTarget,
  toPercent,
  type FuzzyConfig,
  type NutritionValues,
  type Sex,
} from '../../../app/fuzzy/index.ts'

/** Sama dengan EvaluationService.compute di versi AdonisJS: kkal/gram → % target → fuzzy. */
export function compute(config: FuzzyConfig, groupCode: string, sex: Sex, values: NutritionValues) {
  const group = findGroup(config, groupCode)
  const target = portionTarget(config, group.code, sex)
  const percent = toPercent(values, target)
  const result = evaluate(percent, config)
  return { group, target, percent, result }
}
