import type { CategoryKey, EvaluationResult, FuzzyConfig, NutritionValues, Sex } from './engine'

export interface EvaluationItem {
  ingredientId: number | null
  name: string
  grams: number
  kalori: number
  protein: number
  lemak: number
  serat: number | null
}

export type EvaluationSource = 'manual' | 'bahan' | 'simulasi' | 'hitung_ulang'

export interface Evaluation {
  uuid: string
  menuName: string | null
  groupCode: string
  groupLabel: string
  sex: Sex
  values: NutritionValues
  target: NutritionValues
  result: EvaluationResult
  parameterSnapshot: FuzzyConfig
  parameterSetId: string
  parameterSetName: string
  items: EvaluationItem[] | null
  source: EvaluationSource
  createdAt: string // ISO
}

export interface ParameterSet {
  id: string
  name: string
  description: string | null
  config: FuzzyConfig
  isLocked: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Ingredient {
  id: number
  code: string | null
  name: string
  category: string
  kalori: number
  protein: number
  lemak: number
  serat: number | null
  source: 'tkpi' | 'kustom'
}

export interface WeeklyPlan {
  uuid: string
  name: string
  days: Record<number, string> // hari (1–7) → uuid evaluasi
  createdAt: string
}

export interface ExpertCase {
  id: string
  name: string
  groupCode: string
  sex: Sex
  kalori: number
  protein: number
  lemak: number
  serat: number
  expertCategory: CategoryKey
  expertName: string | null
  notes: string | null
}

export const displayName = (e: Evaluation) => e.menuName || 'Menu tanpa nama'
