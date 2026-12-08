/** F-09, F-10: set parameter berversi, Default PRD terkunci, impor/ekspor JSON. */
import { useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CircleCheck, Lock, Plus, Save, Scale, Trash2, TriangleAlert, X } from 'lucide-react'
import { checkConfig, membershipSvg, type ConfigIssue, type FuzzyConfig, type Trapezoid, type VariableKey } from '../lib/engine'
import { activateSet, activeSet, DEFAULT_SET_ID, deleteSet, duplicateSet, importSet, saveSet, useDB } from '../lib/store'
import { measureAgreement } from '../lib/expert'
import { downloadText, fmt, formatDate, NUTRIENT_META, toNumber } from '../lib/format'
import type { ParameterSet } from '../lib/types'
import { CategoryBadge, Page, SvgHtml, confirmDelete, useToast } from '../components/ui'
import { NotFoundPage } from './NotFoundPage'

const exportSet = (set: ParameterSet) => {
  const slug = set.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'parameter'
  downloadText(
    `parameter-${slug}.json`,
    JSON.stringify({ name: set.name, description: set.description, config: set.config }, null, 2),
    'application/json'
  )
}

/* ====================================================================== */
/* Daftar set parameter                                                   */
/* ====================================================================== */

export function ParametersIndexPage() {
  const db = useDB()
  const toast = useToast()
  const navigate = useNavigate()
  const active = activeSet(db)

  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    let parsed: any
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      return toast('Isi berkas bukan JSON yang valid.', 'destructive')
    }
    const check = checkConfig(parsed?.config ?? parsed)
    if (!check.ok) {
      return toast(`Impor gagal: ${check.issues.slice(0, 3).map((i) => i.message).join(' ')}`, 'destructive')
    }
    const set = importSet(String(parsed?.name ?? ''), typeof parsed?.description === 'string' ? parsed.description.slice(0, 1000) : null, check.config)
    toast('Parameter berhasil diimpor sebagai set baru.')
    navigate(`/parameter/${set.id}`)
  }

  return (
    <Page
      title="Parameter fuzzy"
      description='Target gizi per porsi, titik himpunan, konstanta aturan, dan batas kategori. Set "Default PRD" terkunci; ubah lewat salinannya. Setiap evaluasi menyimpan salinan parameter yang dipakainya.'
      actions={
        !active.isLocked && (
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => (activateSet(DEFAULT_SET_ID), toast('Kembali memakai parameter Default PRD.'))}>
            Kembali ke Default PRD
          </button>
        )
      }
    >
      <div className="vstack-lg">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Set parameter</th>
                <th>Status</th>
                <th>Persen porsi</th>
                <th>Diubah</th>
                <th className="right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {db.parameterSets.map((set) => (
                <tr className={set.isActive ? 'is-active' : ''} key={set.id}>
                  <td>
                    <Link className="il" to={`/parameter/${set.id}`}>
                      <strong>{set.name}</strong>
                    </Link>
                    {set.description && <div className="small muted">{set.description}</div>}
                  </td>
                  <td className="nowrap">
                    {set.isActive && (
                      <span className="chip">
                        <CircleCheck size={12} /> dipakai
                      </span>
                    )}{' '}
                    {set.isLocked && (
                      <span className="chip">
                        <Lock size={12} /> terkunci
                      </span>
                    )}
                  </td>
                  <td className="num">{fmt(set.config.portionPercent)}%</td>
                  <td className="small muted nowrap">{formatDate(set.updatedAt)}</td>
                  <td className="right">
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => exportSet(set)}>
                        Ekspor JSON
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                          const copy = duplicateSet(set.id)
                          toast('Salinan dibuat. Ubah angkanya lalu simpan.')
                          navigate(`/parameter/${copy.id}`)
                        }}
                      >
                        Duplikat
                      </button>
                      {!set.isActive && (
                        <button type="button" className="btn btn--secondary btn--sm" onClick={() => (activateSet(set.id), toast(`"${set.name}" sekarang dipakai untuk evaluasi baru.`))}>
                          Pakai
                        </button>
                      )}
                      {!set.isActive && !set.isLocked && (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          aria-label={`Hapus ${set.name}`}
                          onClick={() => confirmDelete('set parameter ini') && (deleteSet(set.id), toast('Set parameter dihapus.'))}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="panel vstack">
          <div>
            <h2 className="h2">Impor parameter</h2>
            <p className="small muted">
              Unggah berkas JSON hasil ekspor (misalnya hasil kalibrasi bersama pakar). Berkas diperiksa dulu dan disimpan
              sebagai set baru yang belum dipakai.
            </p>
          </div>
          <input type="file" accept=".json,application/json" onChange={importFile} aria-label="Pilih berkas JSON" />
        </section>
      </div>
    </Page>
  )
}

/* ====================================================================== */
/* Ubah satu set                                                          */
/* ====================================================================== */

type Draft = any // salinan FuzzyConfig yang angkanya bisa berupa teks saat diketik

const VARIABLE_KEYS: VariableKey[] = ['kalori', 'protein', 'kecukupan', 'lemak', 'serat']

export function ParameterEditPage() {
  const { id } = useParams()
  const db = useDB()
  const set = db.parameterSets.find((s) => s.id === id)
  if (!set) return <NotFoundPage />
  return <ParameterEditor set={set} key={`${set.id}-${set.updatedAt}`} />
}

function ParameterEditor({ set }: { set: ParameterSet }) {
  const db = useDB()
  const toast = useToast()
  const navigate = useNavigate()
  const active = activeSet(db)
  const readonly = set.isLocked

  const [name, setName] = useState(set.name)
  const [description, setDescription] = useState(set.description ?? '')
  const [draft, setDraft] = useState<Draft>(() => structuredClone(set.config))
  const [issues, setIssues] = useState<ConfigIssue[]>([])

  /** Ubah satu nilai di dalam draf, misalnya set(['variables','kalori','sets',0,'params',1], '95'). */
  const setAt = (path: (string | number)[], value: unknown) => {
    const next = structuredClone(draft)
    let obj = next
    for (const key of path.slice(0, -1)) obj = obj[key]
    obj[path[path.length - 1]] = value
    setDraft(next)
  }

  const cases = db.expertCases
  const agreement = cases.length ? measureAgreement(set.config, cases) : null
  const activeAgreement = cases.length && active.id !== set.id ? measureAgreement(active.config, cases) : null

  const save = () => {
    if (name.trim().length < 2) return toast('Nama set minimal 2 karakter.', 'destructive')
    const raw = { ...draft, targetGroups: draft.targetGroups.filter((g: any) => g.code || g.label) }
    const check = checkConfig(raw)
    if (!check.ok) {
      setIssues(check.issues)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return toast(`Parameter belum disimpan: ${check.issues.length} masalah ditemukan.`, 'destructive')
    }
    setIssues([])
    saveSet(set.id, { name: name.trim().slice(0, 120), description: description.trim() || null, config: check.config })
    toast(set.isActive ? 'Parameter disimpan dan langsung dipakai.' : 'Parameter disimpan.')
  }

  /** Variabel untuk pratinjau grafik, memakai angka yang sedang diketik. */
  const previewVariable = (key: VariableKey) => {
    const v = structuredClone(set.config.variables[key])
    v.sets.forEach((s, si) => {
      s.params = s.params.map((p, pi) => {
        const n = toNumber(draft.variables[key].sets[si].params[pi])
        return Number.isFinite(n) ? n : p
      }) as Trapezoid
    })
    return v
  }

  const v = (draft as FuzzyConfig).variables
  const input = (path: (string | number)[], value: unknown, extra: Record<string, unknown> = {}) => (
    <input
      className="field__input field__input--sm num"
      style={{ width: 64 }}
      inputMode="decimal"
      value={String(value ?? '')}
      disabled={readonly}
      onChange={(e) => setAt(path, e.target.value)}
      {...extra}
    />
  )

  return (
    <Page
      title={set.name}
      description={set.isLocked ? 'Set default sesuai PRD. Terkunci — duplikat untuk mengubahnya.' : 'Ubah angka lalu simpan. Grafik pratinjau ikut berubah saat mengetik.'}
      actions={
        <>
          <Link className="btn btn--secondary btn--sm" to="/parameter">
            Semua set
          </Link>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => exportSet(set)}>
            Ekspor JSON
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => {
              const copy = duplicateSet(set.id)
              toast('Salinan dibuat. Ubah angkanya lalu simpan.')
              navigate(`/parameter/${copy.id}`)
            }}
          >
            Duplikat
          </button>
          {!set.isActive && (
            <button type="button" className="btn btn--primary btn--sm" onClick={() => (activateSet(set.id), toast(`"${set.name}" sekarang dipakai untuk evaluasi baru.`))}>
              Pakai set ini
            </button>
          )}
        </>
      }
    >
      <div className="vstack-lg">
        {set.isActive && (
          <div className="note">
            <CircleCheck size={16} />
            <span>Set ini sedang dipakai untuk evaluasi baru.</span>
          </div>
        )}

        {agreement && (
          <div className="note">
            <Scale size={16} />
            <span>
              Kesesuaian dengan penilaian pakar ({agreement.total} menu uji): <strong>{fmt(agreement.percent, 1)}%</strong>
              {activeAgreement && ` · set aktif "${active.name}": ${fmt(activeAgreement.percent, 1)}%`} ·{' '}
              <Link className="il" to={`/uji-pakar?set=${set.id}`}>
                lihat rincian
              </Link>
            </span>
          </div>
        )}

        {issues.length > 0 && (
          <div className="note note--warn" role="alert">
            <TriangleAlert size={16} />
            <div>
              <strong>Parameter belum disimpan:</strong>
              <ul style={{ margin: '6px 0 0 18px' }}>
                {issues.map((issue, i) => (
                  <li key={i}>{issue.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <section className="panel vstack">
          <h2 className="h2">Identitas set</h2>
          <div className="grid-2">
            <div className="field">
              <label className="field__label" htmlFor="name">
                Nama
              </label>
              <input className="field__input" id="name" value={name} disabled={readonly} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="description">
                Keterangan
              </label>
              <input className="field__input" id="description" value={description} disabled={readonly} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
        </section>

        <section className="panel vstack">
          <div>
            <h2 className="h2">Target gizi per porsi (F-10)</h2>
            <p className="small muted">Target porsi = AKG harian × persen porsi. AKG perlu diverifikasi ke Permenkes tentang AKG yang berlaku.</p>
          </div>
          <div className="field" style={{ maxWidth: 260 }}>
            <label className="field__label" htmlFor="portion">
              Persen AKG harian per porsi
            </label>
            <div className="input-unit">
              <input
                className="field__input num"
                id="portion"
                inputMode="decimal"
                value={String(draft.portionPercent)}
                disabled={readonly}
                onChange={(e) => setAt(['portionPercent'], e.target.value)}
              />
              <span className="input-unit__suffix">%</span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table table--compact">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Kelompok sasaran</th>
                  <th>Jenis</th>
                  {NUTRIENT_META.map((n) => (
                    <th className="num" key={n.key}>
                      {n.label} ({n.unit})
                    </th>
                  ))}
                  {!readonly && <th />}
                </tr>
              </thead>
              <tbody>
                {draft.targetGroups.flatMap((g: any, gi: number) =>
                  (['male', 'female'] as const).map((sex) => (
                    <tr key={`${gi}-${sex}`}>
                      <td>
                        {sex === 'male' && (
                          <input className="field__input field__input--sm" style={{ width: 110 }} value={g.code} disabled={readonly} aria-label="Kode kelompok" onChange={(e) => setAt(['targetGroups', gi, 'code'], e.target.value)} />
                        )}
                      </td>
                      <td>
                        {sex === 'male' && (
                          <input className="field__input field__input--sm" style={{ width: 220 }} value={g.label} disabled={readonly} aria-label="Nama kelompok" onChange={(e) => setAt(['targetGroups', gi, 'label'], e.target.value)} />
                        )}
                      </td>
                      <td className="small">{sex === 'male' ? 'Laki-laki' : 'Perempuan'}</td>
                      {NUTRIENT_META.map((n) => (
                        <td className="num" key={n.key}>
                          {input(['targetGroups', gi, sex, n.key], g[sex][n.key], { style: { width: 76 }, 'aria-label': `${n.label} ${sex === 'male' ? 'laki-laki' : 'perempuan'} ${g.label}` })}
                        </td>
                      ))}
                      {!readonly && (
                        <td>
                          {sex === 'male' && (
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              aria-label={`Hapus kelompok ${g.label}`}
                              onClick={() => setDraft({ ...draft, targetGroups: draft.targetGroups.filter((_: any, j: number) => j !== gi) })}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!readonly && (
            <div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  const zero = { kalori: '', protein: '', lemak: '', serat: '' }
                  setDraft({ ...draft, targetGroups: [...draft.targetGroups, { code: '', label: '', male: { ...zero }, female: { ...zero } }] })
                }}
              >
                <Plus size={14} /> Tambah kelompok
              </button>
            </div>
          )}
        </section>

        <section className="vstack">
          <div>
            <h2 className="h2">Himpunan fuzzy</h2>
            <p className="small muted">
              Trapesium [a, b, c, d]. a = b hanya boleh di batas kiri domain dan c = d di batas kanan. Himpunan harus menutup
              seluruh rentang agar Σα tidak pernah nol.
            </p>
          </div>
          {VARIABLE_KEYS.map((key) => {
            const variable = v[key]
            return (
              <div className="panel" key={key}>
                <div className="grid-2" style={{ alignItems: 'start' }}>
                  <div className="vstack-sm">
                    <div className="h3">
                      {variable.label}{' '}
                      <span className="muted small">
                        ({variable.unit}, domain {variable.domain[0]}–{variable.domain[1]}){key === 'kecukupan' ? ' · tahap 2' : ''}
                      </span>
                    </div>
                    <div className="table-wrap">
                      <table className="table table--compact">
                        <thead>
                          <tr>
                            <th>Himpunan</th>
                            <th>a</th>
                            <th>b</th>
                            <th>c</th>
                            <th>d</th>
                          </tr>
                        </thead>
                        <tbody>
                          {variable.sets.flatMap((s, si) => [
                            <tr key={`${s.key}-p`}>
                              <td>
                                <strong>{s.label}</strong>
                              </td>
                              {[0, 1, 2, 3].map((pi) => (
                                <td key={pi}>
                                  {input(['variables', key, 'sets', si, 'params', pi], s.params[pi], {
                                    'aria-label': `${variable.label} ${s.label} titik ${'abcd'[pi]}`,
                                    'aria-invalid': issues.some((i) => i.path === `variables.${key}.${s.key}`),
                                  })}
                                </td>
                              ))}
                            </tr>,
                            <tr key={`${s.key}-n`}>
                              <td colSpan={5}>
                                <input
                                  className="field__input field__input--sm"
                                  style={{ width: '100%' }}
                                  value={s.note ?? ''}
                                  disabled={readonly}
                                  placeholder={`Alasan / rujukan titik ${s.label}`}
                                  aria-label={`Catatan ${variable.label} ${s.label}`}
                                  onChange={(e) => setAt(['variables', key, 'sets', si, 'note'], e.target.value)}
                                />
                              </td>
                            </tr>,
                          ])}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <figure className="chart-card">
                    <SvgHtml svg={membershipSvg(previewVariable(key), null)} />
                  </figure>
                </div>
              </div>
            )
          })}
        </section>

        <section className="panel vstack">
          <h2 className="h2">Aturan tahap 1 (9 aturan): kalori × protein → skor kecukupan</h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="matrix">
              <thead>
                <tr>
                  <th>Kalori \ Protein</th>
                  {v.protein.sets.map((ps) => (
                    <th key={ps.key}>{ps.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {v.kalori.sets.map((ks) => (
                  <tr key={ks.key}>
                    <th scope="row">{ks.label}</th>
                    {v.protein.sets.map((ps) => {
                      const ri = draft.stage1Rules.findIndex((r: any) => r.when.kalori === ks.key && r.when.protein === ps.key)
                      const rule = draft.stage1Rules[ri]
                      return <td key={ps.key}>{input(['stage1Rules', ri, 'output'], rule.output, { 'aria-label': `${rule.id}: kalori ${ks.label}, protein ${ps.label}` })}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel vstack">
          <div>
            <h2 className="h2">Aturan tahap 2 (27 aturan): lemak × kecukupan × serat → skor akhir</h2>
            <p className="small muted">Konstanta keluaran PRD: Tidak Layak 20, Perlu Perbaikan 50, Layak 75, Sangat Layak 95.</p>
          </div>
          <div className="table-wrap">
            <table className="table table--compact">
              <thead>
                <tr>
                  <th>Lemak</th>
                  <th>Kecukupan</th>
                  {v.serat.sets.map((ss) => (
                    <th key={ss.key}>Serat {ss.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {v.lemak.sets.flatMap((ls) =>
                  v.kecukupan.sets.map((cs) => (
                    <tr key={`${ls.key}-${cs.key}`}>
                      <td>{ls.label}</td>
                      <td>{cs.label}</td>
                      {v.serat.sets.map((ss) => {
                        const ri = draft.stage2Rules.findIndex((r: any) => r.when.lemak === ls.key && r.when.kecukupan === cs.key && r.when.serat === ss.key)
                        const rule = draft.stage2Rules[ri]
                        return (
                          <td key={ss.key}>
                            {input(['stage2Rules', ri, 'output'], rule.output, { 'aria-label': `${rule.id}: lemak ${ls.label}, kecukupan ${cs.label}, serat ${ss.label}` })}{' '}
                            <span className="small muted">{rule.id}</span>
                          </td>
                        )
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel vstack">
          <h2 className="h2">Batas kategori</h2>
          <div className="grid-4">
            {draft.categories.map((c: any, ci: number) => (
              <div className="field" key={c.key}>
                <label className="field__label" htmlFor={`cat-${c.key}`}>
                  <CategoryBadge category={c.key} label={c.label} small />
                </label>
                <div className="input-unit">
                  <input
                    className="field__input num"
                    id={`cat-${c.key}`}
                    inputMode="decimal"
                    value={String(c.min)}
                    disabled={ci === 0 || readonly}
                    onChange={(e) => setAt(['categories', ci, 'min'], e.target.value)}
                  />
                  <span className="input-unit__suffix">≥ skor</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel vstack">
          <h2 className="h2">Rujukan</h2>
          <textarea
            rows={4}
            aria-label="Rujukan, satu per baris"
            disabled={readonly}
            value={Array.isArray(draft.sources) ? draft.sources.join('\n') : draft.sources ?? ''}
            onChange={(e) => setAt(['sources'], e.target.value)}
          />
          <p className="small muted">Satu rujukan per baris. Ditampilkan di halaman Tentang metode.</p>
        </section>

        {!readonly && (
          <div className="row">
            <button type="button" className="btn btn--primary" onClick={save}>
              <Save size={15} /> Simpan parameter
            </button>
            <span className="small muted">Evaluasi lama tidak berubah; masing-masing menyimpan salinan parameternya.</span>
          </div>
        )}
      </div>
    </Page>
  )
}
