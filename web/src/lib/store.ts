/**
 * PENYIMPANAN DATA DI BROWSER (localStorage).
 *
 * Versi React tidak punya server/basis data. Semua data pengguna (riwayat,
 * set parameter, bahan kustom, menu mingguan, menu uji) disimpan di browser
 * masing-masing. Data awal (Default PRD, bahan TKPI, menu uji demo) dibuat
 * otomatis saat aplikasi pertama kali dibuka.
 */
import { useSyncExternalStore } from 'react'
import { compute, defaultConfig, type NutritionValues, type Sex } from './engine'
import { SEED_EXPERT_CASES } from './seed'
import type { Evaluation, EvaluationItem, EvaluationSource, ExpertCase, Ingredient, ParameterSet, WeeklyPlan } from './types'

const KEY = 'simbg:db:v1'
export const DEFAULT_SET_ID = 'default'

interface DB {
  version: 1
  evaluations: Evaluation[] // terbaru di depan
  parameterSets: ParameterSet[]
  customIngredients: Ingredient[]
  weeklyPlans: WeeklyPlan[]
  expertCases: ExpertCase[]
}

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

function defaultSet(): ParameterSet {
  return {
    id: DEFAULT_SET_ID,
    name: 'Default PRD',
    description: 'Parameter awal sesuai PRD. Terkunci; buat salinan untuk mengubahnya.',
    config: defaultConfig(),
    isLocked: true,
    isActive: true,
    createdAt: now(),
    updatedAt: now(),
  }
}

function initial(): DB {
  return {
    version: 1,
    evaluations: [],
    parameterSets: [defaultSet()],
    customIngredients: [],
    weeklyPlans: [],
    expertCases: SEED_EXPERT_CASES(),
  }
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      if (parsed?.version === 1 && Array.isArray(parsed.parameterSets)) return parsed
    }
  } catch {
    // data rusak atau localStorage tidak tersedia → mulai dari awal
  }
  return initial()
}

let db: DB = load()
const listeners = new Set<() => void>()

function commit(next: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    throw new Error('Penyimpanan browser penuh. Hapus beberapa riwayat lama lalu coba lagi.')
  }
  db = next
  listeners.forEach((l) => l())
}

// Sinkron antar-tab: perubahan di tab lain ikut tampil
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    db = load()
    listeners.forEach((l) => l())
  }
})

/** Hook React: komponen otomatis render ulang saat data berubah. */
export function useDB(): DB {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => db
  )
}

export const getDB = () => db
export const activeSet = (d: DB = db) =>
  d.parameterSets.find((s) => s.isActive) ?? d.parameterSets.find((s) => s.isLocked) ?? d.parameterSets[0]

/* ---------------------------------------------------------------------- */
/* Evaluasi                                                               */
/* ---------------------------------------------------------------------- */

export interface EvaluationInput {
  menuName?: string | null
  groupCode: string
  sex: Sex
  values: NutritionValues
  items?: EvaluationItem[] | null
  source: EvaluationSource
}

/** Hitung dengan parameter aktif lalu simpan ke riwayat. Bisa melempar FuzzyCoverageError. */
export function addEvaluation(input: EvaluationInput): Evaluation {
  const set = activeSet()
  const { group, target, result } = compute(set.config, input.groupCode, input.sex, input.values)
  const evaluation: Evaluation = {
    uuid: uuid(),
    menuName: input.menuName?.trim() || null,
    groupCode: group.code,
    groupLabel: group.label,
    sex: input.sex,
    values: input.values,
    target,
    result,
    parameterSnapshot: set.config,
    parameterSetId: set.id,
    parameterSetName: set.name,
    items: input.items?.length ? input.items : null,
    source: input.source,
    createdAt: now(),
  }
  commit({ ...db, evaluations: [evaluation, ...db.evaluations] })
  return evaluation
}

export function deleteEvaluation(id: string) {
  commit({
    ...db,
    evaluations: db.evaluations.filter((e) => e.uuid !== id),
    weeklyPlans: db.weeklyPlans.map((p) => ({
      ...p,
      days: Object.fromEntries(Object.entries(p.days).filter(([, u]) => u !== id)),
    })),
  })
}

/* ---------------------------------------------------------------------- */
/* Set parameter                                                          */
/* ---------------------------------------------------------------------- */

export function duplicateSet(fromId?: string): ParameterSet {
  const from = db.parameterSets.find((s) => s.id === fromId) ?? activeSet()
  const set: ParameterSet = {
    ...structuredClone(from),
    id: uuid(),
    name: `${from.name} (salinan)`.slice(0, 120),
    isLocked: false,
    isActive: false,
    createdAt: now(),
    updatedAt: now(),
  }
  commit({ ...db, parameterSets: [...db.parameterSets, set] })
  return set
}

export function saveSet(id: string, patch: Pick<ParameterSet, 'name' | 'description' | 'config'>) {
  commit({
    ...db,
    parameterSets: db.parameterSets.map((s) =>
      s.id === id && !s.isLocked ? { ...s, ...patch, updatedAt: now() } : s
    ),
  })
}

export function activateSet(id: string) {
  commit({ ...db, parameterSets: db.parameterSets.map((s) => ({ ...s, isActive: s.id === id })) })
}

export function deleteSet(id: string) {
  commit({ ...db, parameterSets: db.parameterSets.filter((s) => s.id !== id || s.isLocked || s.isActive) })
}

export function importSet(name: string, description: string | null, config: ParameterSet['config']): ParameterSet {
  const set: ParameterSet = {
    id: uuid(),
    name: `${name || 'Parameter impor'}`.slice(0, 110) + ' (impor)',
    description,
    config,
    isLocked: false,
    isActive: false,
    createdAt: now(),
    updatedAt: now(),
  }
  commit({ ...db, parameterSets: [...db.parameterSets, set] })
  return set
}

/* ---------------------------------------------------------------------- */
/* Bahan kustom                                                           */
/* ---------------------------------------------------------------------- */

export function addIngredient(input: Omit<Ingredient, 'id' | 'code' | 'source'>) {
  const id = Math.max(10000, ...db.customIngredients.map((i) => i.id)) + 1
  commit({ ...db, customIngredients: [...db.customIngredients, { ...input, id, code: null, source: 'kustom' }] })
}

export function deleteIngredient(id: number) {
  commit({ ...db, customIngredients: db.customIngredients.filter((i) => i.id !== id) })
}

/* ---------------------------------------------------------------------- */
/* Menu mingguan                                                          */
/* ---------------------------------------------------------------------- */

export function addWeeklyPlan(name: string): WeeklyPlan {
  const plan: WeeklyPlan = { uuid: uuid(), name, days: {}, createdAt: now() }
  commit({ ...db, weeklyPlans: [plan, ...db.weeklyPlans] })
  return plan
}

export function setWeeklyDay(planId: string, day: number, evaluationUuid: string | null) {
  commit({
    ...db,
    weeklyPlans: db.weeklyPlans.map((p) => {
      if (p.uuid !== planId) return p
      const days = { ...p.days }
      if (evaluationUuid) days[day] = evaluationUuid
      else delete days[day]
      return { ...p, days }
    }),
  })
}

export function deleteWeeklyPlan(id: string) {
  commit({ ...db, weeklyPlans: db.weeklyPlans.filter((p) => p.uuid !== id) })
}

/* ---------------------------------------------------------------------- */
/* Menu uji pakar                                                         */
/* ---------------------------------------------------------------------- */

export function addExpertCases(cases: Omit<ExpertCase, 'id'>[]) {
  commit({ ...db, expertCases: [...db.expertCases, ...cases.map((c) => ({ ...c, id: uuid() }))] })
}

export function deleteExpertCase(id: string) {
  commit({ ...db, expertCases: db.expertCases.filter((c) => c.id !== id) })
}

export function clearExpertCases() {
  commit({ ...db, expertCases: [] })
}

/** Hapus semua data di browser ini dan kembali ke kondisi awal. */
export function resetAll() {
  commit(initial())
}
