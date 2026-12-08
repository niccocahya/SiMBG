/** F-14: uji kesesuaian sistem dengan penilaian pakar. */
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, FileSpreadsheet, Scale, Trash2 } from 'lucide-react'
import { parseCsv, parseDecimal, toCsv, type CategoryKey, type Sex } from '../lib/engine'
import { activeSet, addExpertCases, clearExpertCases, deleteExpertCase, useDB } from '../lib/store'
import { measureAgreement } from '../lib/expert'
import { downloadText, fmt, NUTRIENT_META, toNumber } from '../lib/format'
import { checkNumber, type Errors } from '../lib/validate'
import type { ExpertCase } from '../lib/types'
import { CategoryBadge, Page, confirmDelete, useToast } from '../components/ui'

const TARGET = 80
const CATEGORY_KEYS: CategoryKey[] = ['tidak_layak', 'perlu_perbaikan', 'layak', 'sangat_layak']
const CSV_HEADER = ['name', 'group_code', 'sex', 'kalori', 'protein', 'lemak', 'serat', 'expert_category', 'expert_name', 'notes']

/** Menerima kunci kategori maupun labelnya ("Perlu Perbaikan"). */
const normalizeCategory = (value: string): CategoryKey | null => {
  const key = value.trim().toLowerCase().replace(/\s+/g, '_') as CategoryKey
  return CATEGORY_KEYS.includes(key) ? key : null
}

const EMPTY_FORM = { name: '', groupCode: 'sd_7_9', sex: 'avg', kalori: '', protein: '', lemak: '', serat: '', expertCategory: 'layak', expertName: '' }

export function ExpertPage() {
  const db = useDB()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const active = activeSet(db)
  const chosen = db.parameterSets.find((s) => s.id === params.get('set')) ?? active
  const compareWith = db.parameterSets.find((s) => s.id === params.get('banding'))
  const report = measureAgreement(chosen.config, db.expertCases)
  const compareReport = compareWith ? measureAgreement(compareWith.config, db.expertCases) : null
  const categories = active.config.categories
  const catLabel = (key: string | null) => categories.find((c) => c.key === key)?.label ?? '–'

  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM)
  const [errors, setErrors] = useState<Errors>({})

  const importCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const rows = parseCsv(await file.text())
    const valid: Omit<ExpertCase, 'id'>[] = []
    const problems: number[] = []
    rows.forEach((r, i) => {
      const values = ['kalori', 'protein', 'lemak', 'serat'].map((k) => parseDecimal(r[k]))
      const category = normalizeCategory(r.expert_category ?? '')
      if (!r.name || values.some((v) => v === null || v < 0) || !category) return problems.push(i + 2)
      valid.push({
        name: r.name.slice(0, 150),
        groupCode: (r.group_code || 'sd_7_9').slice(0, 40),
        sex: (['avg', 'L', 'P'].includes(r.sex) ? r.sex : 'avg') as Sex,
        kalori: values[0]!,
        protein: values[1]!,
        lemak: values[2]!,
        serat: values[3]!,
        expertCategory: category,
        expertName: r.expert_name?.slice(0, 120) || null,
        notes: r.notes?.slice(0, 500) || null,
      })
    })
    if (valid.length) addExpertCases(valid)
    const msg = `${valid.length} menu uji diimpor.`
    if (problems.length) toast(`${msg} ${problems.length} baris dilewati (baris ${problems.slice(0, 5).join(', ')}): periksa angka dan kategori.`, 'destructive')
    else toast(msg)
  }

  const template = () =>
    downloadText(
      'templat-menu-uji.csv',
      toCsv(CSV_HEADER, [['Nasi, ikan kukus, sayur bayam, pisang', 'sd_7_9', 'avg', 500, 12.5, 16, 7.2, 'sangat_layak', 'Nama pakar', '']]),
      'text/csv;charset=utf-8'
    )

  const exportResult = () =>
    downloadText(
      'hasil-uji-pakar.csv',
      toCsv(
        ['Menu', 'Kelompok', 'Kalori', 'Protein', 'Lemak', 'Serat', 'Kategori pakar', 'Skor sistem', 'Kategori sistem', 'Sesuai', 'Pakar'],
        [
          ...report.rows.map((r) => [
            r.case.name,
            r.case.groupCode,
            r.case.kalori,
            r.case.protein,
            r.case.lemak,
            r.case.serat,
            catLabel(r.case.expertCategory),
            r.score === null ? '' : Number(r.score.toFixed(2)),
            catLabel(r.systemCategory),
            r.match ? 'ya' : 'tidak',
            r.case.expertName ?? '',
          ]),
          [],
          ['Parameter', chosen.name],
          ['Kesesuaian', `${report.matches} dari ${report.total} (${report.percent.toFixed(1).replace('.', ',')}%)`],
        ]
      ),
      'text/csv;charset=utf-8'
    )

  const add = (e: FormEvent) => {
    e.preventDefault()
    const errs: Errors = {}
    if (form.name.trim().length < 2) errs.name = 'Nama minimal 2 karakter.'
    for (const n of NUTRIENT_META) {
      const msg = checkNumber(form[n.key], n.label, 0, n.key === 'kalori' ? 3000 : n.key === 'serat' ? 100 : 300)
      if (msg) errs[n.key] = msg
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    addExpertCases([
      {
        name: form.name.trim().slice(0, 150),
        groupCode: form.groupCode,
        sex: form.sex as Sex,
        kalori: toNumber(form.kalori),
        protein: toNumber(form.protein),
        lemak: toNumber(form.lemak),
        serat: toNumber(form.serat),
        expertCategory: form.expertCategory as CategoryKey,
        expertName: form.expertName.trim() || null,
        notes: null,
      },
    ])
    toast('Menu uji ditambahkan.')
    setForm(EMPTY_FORM)
  }

  const pickSet = (key: 'set' | 'banding', value: string) => {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    setParams(next)
  }

  return (
    <Page
      title="Uji kesesuaian dengan pakar"
      description="Bandingkan kategori sistem dengan penilaian pakar gizi pada 20–30 menu uji. Target PRD: minimal 80% menu masuk kategori yang sama."
      actions={
        <>
          <button type="button" className="btn btn--secondary btn--sm" onClick={template}>
            <Download size={14} /> Templat CSV
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={exportResult} disabled={!report.total}>
            <FileSpreadsheet size={14} /> Ekspor hasil
          </button>
        </>
      }
    >
      <div className="vstack-lg">
        <div className="panel row" style={{ padding: 16 }}>
          <label className="small" htmlFor="set">
            Hitung dengan
          </label>
          <select id="set" value={chosen.id} onChange={(e) => pickSet('set', e.target.value)}>
            {db.parameterSets.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
                {s.isActive ? ' (aktif)' : ''}
              </option>
            ))}
          </select>
          <label className="small" htmlFor="banding">
            bandingkan dengan
          </label>
          <select id="banding" value={compareWith?.id ?? ''} onChange={(e) => pickSet('banding', e.target.value)}>
            <option value="">—</option>
            {db.parameterSets.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {!report.total ? (
          <div className="empty">
            <div className="empty__mark">
              <Scale size={22} />
            </div>
            <h1>Belum ada menu uji</h1>
            <p>Impor CSV dari templat atau tambahkan menu satu per satu di bawah.</p>
          </div>
        ) : (
          <>
            <div className="grid-3">
              <div className="panel" data-cat={report.percent >= TARGET ? 'layak' : 'tidak_layak'}>
                <div className="small muted">Kesesuaian · {chosen.name}</div>
                <div className="score-ring__value" style={{ color: 'var(--cat-color)' }}>
                  {fmt(report.percent, 1)}%
                </div>
                <div className="small">
                  {report.matches} dari {report.total} menu sama kategorinya · target ≥ {TARGET}%
                </div>
              </div>
              {compareReport && compareWith && (
                <div className="panel" data-cat={compareReport.percent >= TARGET ? 'layak' : 'tidak_layak'}>
                  <div className="small muted">Kesesuaian · {compareWith.name}</div>
                  <div className="score-ring__value" style={{ color: 'var(--cat-color)' }}>
                    {fmt(compareReport.percent, 1)}%
                  </div>
                  <div className="small">
                    {compareReport.matches} dari {compareReport.total} menu
                  </div>
                </div>
              )}
              <div className="panel vstack-sm" style={compareReport ? undefined : { gridColumn: 'span 2' }}>
                <div className="h3">Confusion matrix (baris = pakar, kolom = sistem)</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="matrix">
                    <thead>
                      <tr>
                        <th>Pakar \ Sistem</th>
                        {report.categories.map((c) => (
                          <th key={c.key}>{c.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.categories.map((a) => (
                        <tr key={a.key}>
                          <th scope="row">{a.label}</th>
                          {report.categories.map((b) => {
                            const count = report.confusion[a.key][b.key]
                            return (
                              <td key={b.key} className={count > 0 && a.key === b.key ? 'is-active' : ''} style={{ ['--alpha' as string]: 1 }}>
                                {count}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Menu uji</th>
                    {NUTRIENT_META.map((n) => (
                      <th className="num" key={n.key}>
                        {n.label}
                      </th>
                    ))}
                    <th>Pakar</th>
                    <th className="num">Skor</th>
                    <th>Sistem</th>
                    {compareReport && compareWith && <th>{compareWith.name}</th>}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, i) => (
                    <tr className={row.match ? '' : 'is-active'} key={row.case.id}>
                      <td>
                        {row.case.name}
                        <div className="small muted">
                          {row.case.groupCode}
                          {row.case.expertName ? ` · ${row.case.expertName}` : ''}
                        </div>
                      </td>
                      {NUTRIENT_META.map((n) => (
                        <td className="num" key={n.key}>
                          {fmt(row.case[n.key], 1)}
                        </td>
                      ))}
                      <td>
                        <CategoryBadge category={row.case.expertCategory} label={catLabel(row.case.expertCategory)} small />
                      </td>
                      <td className="num">{row.score === null ? '–' : fmt(row.score, 1)}</td>
                      <td className="nowrap">
                        {row.systemCategory ? (
                          <CategoryBadge category={row.systemCategory} label={catLabel(row.systemCategory)} small />
                        ) : (
                          <span className="field__error">{row.error}</span>
                        )}{' '}
                        {row.match ? '✓' : '✗'}
                      </td>
                      {compareReport && (
                        <td className="nowrap">
                          {catLabel(compareReport.rows[i].systemCategory)} {compareReport.rows[i].match ? '✓' : '✗'}
                        </td>
                      )}
                      <td className="right">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          aria-label={`Hapus ${row.case.name}`}
                          onClick={() => confirmDelete('menu uji ini') && (deleteExpertCase(row.case.id), toast('Menu uji dihapus.'))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small muted">
              Baris berwarna = kategori sistem berbeda dengan pakar. Pakai daftar ini untuk kalibrasi titik himpunan dan
              konstanta aturan di halaman Parameter.
            </p>
          </>
        )}

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="panel vstack">
            <h2 className="h2">Impor menu uji (CSV)</h2>
            <p className="small muted">
              Kolom: name; group_code; sex (avg/L/P); kalori; protein; lemak; serat (kkal dan gram per porsi); expert_category
              (tidak_layak, perlu_perbaikan, layak, sangat_layak); expert_name; notes.
            </p>
            <input type="file" accept=".csv,text/csv" onChange={importCsv} aria-label="Pilih berkas CSV" />
            {report.total > 0 && (
              <div>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  onClick={() => confirmDelete('semua menu uji') && (clearExpertCases(), toast('Semua menu uji dihapus.'))}
                >
                  Hapus semua menu uji
                </button>
              </div>
            )}
          </section>

          <section className="panel vstack">
            <h2 className="h2">Tambah satu menu uji</h2>
            <form className="vstack" onSubmit={add} noValidate>
              <div className="field">
                <label className="field__label" htmlFor="ex-name">
                  Nama menu
                </label>
                <input className="field__input" id="ex-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {errors.name && <span className="field__error">{errors.name}</span>}
              </div>
              <div className="grid-2">
                <div className="field">
                  <label className="field__label" htmlFor="ex-group">
                    Kelompok
                  </label>
                  <select id="ex-group" value={form.groupCode} onChange={(e) => setForm({ ...form, groupCode: e.target.value })}>
                    {active.config.targetGroups.map((g) => (
                      <option value={g.code} key={g.code}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="ex-sex">
                    Jenis kelamin
                  </label>
                  <select id="ex-sex" value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                    <option value="avg">Rata-rata L/P</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
              </div>
              <div className="grid-4">
                {NUTRIENT_META.map((n) => (
                  <div className="field" key={n.key}>
                    <label className="field__label" htmlFor={`ex-${n.key}`}>
                      {n.label} ({n.unit})
                    </label>
                    <input
                      className="field__input num"
                      id={`ex-${n.key}`}
                      inputMode="decimal"
                      value={form[n.key]}
                      onChange={(e) => setForm({ ...form, [n.key]: e.target.value })}
                    />
                    {errors[n.key] && <span className="field__error">{errors[n.key]}</span>}
                  </div>
                ))}
              </div>
              <div className="grid-2">
                <div className="field">
                  <label className="field__label" htmlFor="ex-cat">
                    Kategori menurut pakar
                  </label>
                  <select id="ex-cat" value={form.expertCategory} onChange={(e) => setForm({ ...form, expertCategory: e.target.value })}>
                    {categories.map((c) => (
                      <option value={c.key} key={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="ex-expert">
                    Nama pakar
                  </label>
                  <input className="field__input" id="ex-expert" value={form.expertName} onChange={(e) => setForm({ ...form, expertName: e.target.value })} />
                </div>
              </div>
              <div>
                <button className="btn btn--primary btn--sm" type="submit">
                  Tambah
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </Page>
  )
}
