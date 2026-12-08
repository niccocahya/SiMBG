/** F-01, F-02, F-03, F-07: form evaluasi (isi manual atau hitung dari bahan). */
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Calculator, Target, TriangleAlert, X } from 'lucide-react'
import { portionTarget, type NutritionValues, type Sex } from '../lib/engine'
import { activeSet, addEvaluation, useDB } from '../lib/store'
import { TKPI, SAMPLES } from '../lib/seed'
import { fmt, NUTRIENT_META, toNumber } from '../lib/format'
import { LIMITS, validateNutrition, type Errors } from '../lib/validate'
import type { EvaluationItem, Ingredient } from '../lib/types'
import { Disclaimer, Page, useToast } from '../components/ui'

type Mode = 'manual' | 'bahan'
type Row = { id: number; grams: string }

export function EvaluatePage() {
  const db = useDB()
  const set = activeSet(db)
  const groups = set.config.targetGroups
  const [params] = useSearchParams()
  const from = db.evaluations.find((e) => e.uuid === params.get('dari'))
  const navigate = useNavigate()
  const toast = useToast()

  const ingredients: Ingredient[] = useMemo(() => [...TKPI, ...db.customIngredients], [db.customIngredients])
  const defaultGroup = groups.some((g) => g.code === 'sd_7_9') ? 'sd_7_9' : groups[0].code

  const [mode, setMode] = useState<Mode>(from?.items ? 'bahan' : 'manual')
  const [menuName, setMenuName] = useState(from?.menuName ?? '')
  const [groupCode, setGroupCode] = useState(from?.groupCode ?? defaultGroup)
  const [sex, setSex] = useState<Sex>(from?.sex ?? 'avg')
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(NUTRIENT_META.map((n) => [n.key, from ? String(from.values[n.key]) : '']))
  )
  const [rows, setRows] = useState<Row[]>(
    from?.items?.filter((i) => i.ingredientId !== null).map((i) => ({ id: i.ingredientId!, grams: String(i.grams) })) ?? []
  )
  const [search, setSearch] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  const group = groups.find((g) => g.code === groupCode) ?? groups[0]
  const sameSex = (['kalori', 'protein', 'lemak', 'serat'] as const).every((n) => group.male[n] === group.female[n])
  const effectiveSex: Sex = sameSex ? 'avg' : sex
  const target = portionTarget(set.config, group.code, effectiveSex)

  /* ---------- hitung dari bahan ---------- */
  const ingredient = (id: number) => ingredients.find((i) => i.id === id)
  const itemValue = (row: Row, n: keyof NutritionValues) => {
    const ing = ingredient(row.id)
    const g = toNumber(row.grams)
    if (!ing || !Number.isFinite(g)) return NaN
    return ((ing[n] ?? 0) * g) / 100
  }
  const totals = useMemo(() => {
    const t: NutritionValues = { kalori: 0, protein: 0, lemak: 0, serat: 0 }
    for (const row of rows) for (const n of NUTRIENT_META) t[n.key] += itemValue(row, n.key) || 0
    for (const n of NUTRIENT_META) t[n.key] = Math.round(t[n.key] * 1000) / 1000
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, ingredients])
  const missingFiber = rows.map((r) => ingredient(r.id)).filter((i) => i && i.serat === null).map((i) => i!.name)
  const filtered = search.trim()
    ? ingredients.filter((i) => i.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 30)
    : []

  /* ---------- persen langsung ---------- */
  const current = (n: keyof NutritionValues) => (mode === 'bahan' ? totals[n] : toNumber(values[n]))
  const pct = (n: keyof NutritionValues) => {
    const v = current(n)
    return target[n] > 0 && Number.isFinite(v) ? (v / target[n]) * 100 : NaN
  }
  const pctClass = (n: keyof NutritionValues) => {
    const p = pct(n)
    if (!Number.isFinite(p)) return ''
    if (n === 'serat') return p >= 100 ? 'pct--ok' : 'pct--low'
    return p < 90 ? 'pct--low' : p > 110 ? 'pct--high' : 'pct--ok'
  }

  const fillSample = (s: (typeof SAMPLES)[number]) => {
    setMode('manual')
    setMenuName(s.name)
    setValues(
      Object.fromEntries(
        NUTRIENT_META.map((n) => [n.key, String(Math.round(((s.percent[n.key] * target[n.key]) / 100) * 1000) / 1000)])
      )
    )
    setErrors({})
  }

  /* ---------- simpan ---------- */
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    let nutrition: NutritionValues
    let items: EvaluationItem[] | null = null

    if (menuName.length > 150) return setErrors({ menuName: 'Nama menu maksimal 150 karakter.' })

    if (mode === 'manual') {
      const errs = validateNutrition(values)
      setErrors(errs)
      if (Object.keys(errs).length) return
      nutrition = Object.fromEntries(NUTRIENT_META.map((n) => [n.key, toNumber(values[n.key])])) as NutritionValues
    } else {
      const bad = rows.find((r) => !(toNumber(r.grams) > 0 && toNumber(r.grams) <= 5000))
      if (!rows.length) return setErrors({ items: 'Tambahkan minimal satu bahan.' })
      if (bad) return setErrors({ items: 'Berat setiap bahan harus angka antara 0,1 dan 5000 gram.' })
      const tooHigh = NUTRIENT_META.find((n) => totals[n.key] > LIMITS[n.key].max)
      if (totals.kalori < 1 || tooHigh) {
        return setErrors({
          items: tooHigh
            ? `Total ${tooHigh.label.toLowerCase()} dari bahan melebihi batas wajar satu porsi. Periksa beratnya.`
            : 'Total kalori dari bahan terlalu kecil. Tambah bahan atau beratnya.',
        })
      }
      nutrition = totals
      items = rows.map((r) => {
        const ing = ingredient(r.id)!
        const g = toNumber(r.grams)
        return {
          ingredientId: ing.id,
          name: ing.name,
          grams: g,
          kalori: (ing.kalori * g) / 100,
          protein: (ing.protein * g) / 100,
          lemak: (ing.lemak * g) / 100,
          serat: ing.serat === null ? null : (ing.serat * g) / 100,
        }
      })
    }

    try {
      const saved = addEvaluation({ menuName, groupCode: group.code, sex: effectiveSex, values: nutrition, items, source: mode })
      navigate(`/evaluasi/${saved.uuid}`)
    } catch (err) {
      toast((err as Error).message, 'destructive')
    }
  }

  return (
    <Page
      title="Evaluasi kelayakan gizi menu"
      description="Isi kandungan gizi satu porsi menu. Sistem menilai kecukupan energi-protein dan keseimbangan lemak-serat dengan Fuzzy Sugeno dua tahap."
    >
      <form className="vstack-lg" onSubmit={submit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="note note--warn" role="alert">
            <TriangleAlert size={16} />
            <span>Periksa kembali isian yang ditandai di bawah.</span>
          </div>
        )}

        <div className="panel vstack">
          <div className="grid-3">
            <div className="field">
              <label className="field__label" htmlFor="menuName">
                Nama menu (opsional)
              </label>
              <input
                className="field__input"
                id="menuName"
                value={menuName}
                maxLength={150}
                onChange={(e) => setMenuName(e.target.value)}
                placeholder="Misal: Nasi, ayam goreng, sayur bayam"
              />
              {errors.menuName && <span className="field__error">{errors.menuName}</span>}
            </div>
            <div className="field">
              <label className="field__label" htmlFor="groupCode">
                Kelompok sasaran
              </label>
              <select id="groupCode" value={group.code} onChange={(e) => setGroupCode(e.target.value)}>
                {groups.map((g) => (
                  <option value={g.code} key={g.code}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="sex">
                Jenis kelamin (acuan AKG)
              </label>
              <select id="sex" value={effectiveSex} disabled={sameSex} onChange={(e) => setSex(e.target.value as Sex)}>
                <option value="avg">Rata-rata laki-laki dan perempuan</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
              {sameSex && <span className="field__hint">AKG kelompok ini sama untuk laki-laki dan perempuan.</span>}
            </div>
          </div>

          <div className="note">
            <Target size={16} />
            <span>
              Target satu porsi ({fmt(set.config.portionPercent)}% AKG harian): <strong>{fmt(target.kalori, 0)} kkal</strong>,
              protein <strong>{fmt(target.protein, 1)} g</strong>, lemak <strong>{fmt(target.lemak, 1)} g</strong>, serat{' '}
              <strong>{fmt(target.serat, 1)} g</strong>.
            </span>
          </div>
        </div>

        <div className="panel vstack">
          <div className="row row--between">
            <div className="tabs" role="tablist" aria-label="Cara mengisi">
              <button type="button" className="tabs__btn" role="tab" aria-selected={mode === 'manual'} onClick={() => setMode('manual')}>
                Isi manual
              </button>
              <button type="button" className="tabs__btn" role="tab" aria-selected={mode === 'bahan'} onClick={() => setMode('bahan')}>
                Hitung dari bahan
              </button>
            </div>
            {mode === 'manual' && (
              <div className="row">
                <span className="small muted">Isi contoh:</span>
                {SAMPLES.map((s) => (
                  <button type="button" className="chip" key={s.name} onClick={() => fillSample(s)}>
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {mode === 'manual' ? (
            <div className="grid-4">
              {NUTRIENT_META.map((n) => (
                <div className="field" key={n.key}>
                  <label className="field__label" htmlFor={n.key}>
                    {n.label} per porsi
                  </label>
                  <div className="input-unit">
                    <input
                      className="field__input num"
                      id={n.key}
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      value={values[n.key]}
                      aria-invalid={!!errors[n.key]}
                      onChange={(e) => setValues({ ...values, [n.key]: e.target.value })}
                    />
                    <span className="input-unit__suffix">{n.unit}</span>
                  </div>
                  <div className="nutrient-field__meta">
                    <span>
                      Target {fmt(target[n.key], 1)} {n.unit}
                    </span>
                    <span className={`pct ${pctClass(n.key)}`}>{Number.isFinite(pct(n.key)) ? `${fmt(pct(n.key), 0)}% target` : ''}</span>
                  </div>
                  {errors[n.key] && <span className="field__error">{errors[n.key]}</span>}
                </div>
              ))}
            </div>
          ) : (
            <div className="vstack">
              <div className="grid-2">
                <div className="field">
                  <label className="field__label" htmlFor="search">
                    Cari bahan (Tabel Komposisi Pangan Indonesia)
                  </label>
                  <input
                    className="field__input"
                    id="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Ketik: nasi, telur, bayam, minyak…"
                    autoComplete="off"
                  />
                  {search.trim() && (
                    <div className="picker">
                      {filtered.map((ing) => (
                        <button
                          type="button"
                          className="picker__item"
                          key={ing.id}
                          onClick={() => {
                            setRows([...rows, { id: ing.id, grams: '100' }])
                            setSearch('')
                          }}
                        >
                          <span>{ing.name}</span>
                          <span className="muted small">
                            {fmt(ing.kalori, 0)} kkal/100 g{ing.source === 'kustom' ? ' · kustom' : ''}
                          </span>
                        </button>
                      ))}
                      {!filtered.length && <div className="picker__item muted">Tidak ada bahan yang cocok.</div>}
                    </div>
                  )}
                  <span className="field__hint">
                    Nilai per 100 gram berat dapat dimakan. Jangan lupa memasukkan minyak goreng bila lauk digoreng.{' '}
                    <Link className="il" to="/bahan">
                      Tambah bahan sendiri
                    </Link>
                  </span>
                </div>
                {missingFiber.length > 0 && (
                  <div className="note">
                    <TriangleAlert size={16} />
                    <span>
                      Data serat tidak tersedia untuk <strong>{missingFiber.join(', ')}</strong>, dihitung 0. Serat
                      sebenarnya mungkin lebih tinggi.
                    </span>
                  </div>
                )}
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Bahan</th>
                      <th className="num">Berat (g)</th>
                      {NUTRIENT_META.map((n) => (
                        <th className="num" key={n.key}>
                          {n.label}
                        </th>
                      ))}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i}>
                        <td>{ingredient(row.id)?.name ?? 'Bahan tidak ditemukan'}</td>
                        <td className="num">
                          <input
                            className="field__input field__input--sm num"
                            style={{ width: 80 }}
                            inputMode="decimal"
                            aria-label="Berat (gram)"
                            value={row.grams}
                            onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, grams: e.target.value } : r)))}
                          />
                        </td>
                        {NUTRIENT_META.map((n) => (
                          <td className="num" key={n.key}>
                            {n.key === 'serat' && ingredient(row.id)?.serat === null ? '–' : fmt(itemValue(row, n.key), 1)}
                          </td>
                        ))}
                        <td className="right">
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            aria-label="Hapus bahan"
                            onClick={() => setRows(rows.filter((_, j) => j !== i))}
                          >
                            <X size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!rows.length && (
                      <tr>
                        <td colSpan={7} className="muted">
                          Belum ada bahan. Cari lalu klik bahan untuk menambahkannya.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {rows.length > 0 && (
                    <tfoot>
                      <tr>
                        <th>Total per porsi</th>
                        <th />
                        {NUTRIENT_META.map((n) => (
                          <th className="num" key={n.key}>
                            {fmt(totals[n.key], 1)}
                            <span className={`pct ${pctClass(n.key)}`}> · {fmt(pct(n.key), 0)}%</span>
                          </th>
                        ))}
                        <th />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
              {errors.items && <span className="field__error">{errors.items}</span>}
            </div>
          )}
        </div>

        <div className="row row--between">
          <Disclaimer />
          <button type="submit" className="btn btn--primary" disabled={mode === 'bahan' && !rows.length}>
            <Calculator size={16} />
            Hitung kelayakan
          </button>
        </div>
      </form>
    </Page>
  )
}
