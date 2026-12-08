/**
 * Data awal yang dibundel ke dalam aplikasi, dibaca dari file CSV yang sama
 * dengan seeder versi AdonisJS (database/data/).
 */
import tkpiCsv from '../../../database/data/tkpi_subset.csv?raw'
import menuUjiCsv from '../../../database/data/menu_uji_contoh.csv?raw'
import { parseCsv, parseDecimal, type CategoryKey, type Sex } from './engine'
import type { ExpertCase, Ingredient } from './types'

/** Bahan TKPI (tidak bisa diubah/dihapus pengguna). ID 1, 2, 3, … sesuai urutan CSV. */
export const TKPI: Ingredient[] = parseCsv(tkpiCsv).map((r, i) => ({
  id: i + 1,
  code: r.code,
  name: r.name,
  category: r.category,
  kalori: parseDecimal(r.kalori) ?? 0,
  protein: parseDecimal(r.protein) ?? 0,
  lemak: parseDecimal(r.lemak) ?? 0,
  serat: parseDecimal(r.serat),
  source: 'tkpi',
}))

export const SEED_EXPERT_CASES = (): ExpertCase[] =>
  parseCsv(menuUjiCsv).map((r, i) => ({
    id: `demo-${i + 1}`,
    name: r.name,
    groupCode: r.group_code,
    sex: (r.sex || 'avg') as Sex,
    kalori: parseDecimal(r.kalori) ?? 0,
    protein: parseDecimal(r.protein) ?? 0,
    lemak: parseDecimal(r.lemak) ?? 0,
    serat: parseDecimal(r.serat) ?? 0,
    expertCategory: r.expert_category as CategoryKey,
    expertName: r.expert_name || null,
    notes: r.notes || null,
  }))

/** Menu contoh untuk tombol "Isi contoh", dalam % target (berlaku untuk semua kelompok). */
export const SAMPLES = [
  { name: 'Contoh PRD: lauk goreng, sayur sedikit', percent: { kalori: 95, protein: 80, lemak: 120, serat: 55 } },
  { name: 'Nasi, ikan kukus, sayur bayam, buah', percent: { kalori: 100, protein: 105, lemak: 95, serat: 105 } },
  { name: 'Nasi uduk, nugget goreng, kerupuk', percent: { kalori: 125, protein: 70, lemak: 180, serat: 20 } },
  { name: 'Nasi sedikit, sayur bening', percent: { kalori: 60, protein: 45, lemak: 40, serat: 90 } },
]
