/** F-08, F-11, F-12: riwayat evaluasi, perbandingan, ekspor CSV. */
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Columns3, FileSpreadsheet, Inbox } from 'lucide-react'
import { toCsv } from '../lib/engine'
import { activeSet, useDB } from '../lib/store'
import { displayName, type Evaluation } from '../lib/types'
import { downloadText, fmt, formatDate, NUTRIENT_META } from '../lib/format'
import { CategoryBadge, Page, ScoreBars } from '../components/ui'

const PER_PAGE = 20
const SOURCE_LABEL = { manual: '', bahan: 'dari bahan', simulasi: 'simulasi', hitung_ulang: 'hitung ulang' }

export function HistoryPage() {
  const db = useDB()
  const active = activeSet(db)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [picked, setPicked] = useState<string[]>([])

  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const group = params.get('group') ?? ''
  const sort = params.get('sort') ?? 'terbaru'
  const page = Math.max(1, Number(params.get('page')) || 1)

  let list = db.evaluations.filter(
    (e) =>
      (!q || displayName(e).toLowerCase().includes(q.toLowerCase())) &&
      (!category || e.result.category === category) &&
      (!group || e.groupCode === group)
  )
  list = [...list].sort((a, b) => {
    if (sort === 'terlama') return a.createdAt.localeCompare(b.createdAt)
    if (sort === 'skor_tinggi') return b.result.score - a.result.score
    if (sort === 'skor_rendah') return a.result.score - b.result.score
    return b.createdAt.localeCompare(a.createdAt)
  })
  const lastPage = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const exportCsv = () =>
    downloadText(
      'riwayat-evaluasi.csv',
      toCsv(
        ['Tanggal', 'Menu', 'Kelompok', 'Jenis kelamin', 'Kalori (kkal)', 'Protein (g)', 'Lemak (g)', 'Serat (g)', 'Kalori (%)', 'Protein (%)', 'Lemak (%)', 'Serat (%)', 'Skor kecukupan', 'Skor akhir', 'Kategori', 'Alasan', 'Parameter'],
        list.map((e) => [
          e.createdAt.slice(0, 16).replace('T', ' '),
          displayName(e),
          e.groupLabel,
          e.sex,
          ...NUTRIENT_META.map((n) => e.values[n.key]),
          ...NUTRIENT_META.map((n) => Number(e.result.percent[n.key].toFixed(2))),
          Number(e.result.stage1.output.toFixed(2)),
          Number(e.result.score.toFixed(2)),
          e.result.categoryLabel,
          e.result.reasons.map((r) => r.text).join('; '),
          e.parameterSetName,
        ])
      ),
      'text/csv;charset=utf-8'
    )

  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])

  return (
    <Page
      title="Riwayat evaluasi"
      description="Semua evaluasi yang tersimpan di browser ini beserta jejak hitungnya."
      actions={
        <button type="button" className="btn btn--secondary btn--sm" onClick={exportCsv} disabled={!list.length}>
          <FileSpreadsheet size={14} /> Ekspor CSV
        </button>
      }
    >
      <div className="vstack">
        <div className="panel row" style={{ padding: 16 }}>
          <input
            className="field__input"
            defaultValue={q}
            key={q}
            placeholder="Cari nama menu"
            style={{ flex: '1 1 200px' }}
            onKeyDown={(e) => e.key === 'Enter' && update({ q: (e.target as HTMLInputElement).value })}
            onBlur={(e) => e.target.value !== q && update({ q: e.target.value })}
            aria-label="Cari nama menu"
          />
          <select aria-label="Kategori" value={category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">Semua kategori</option>
            {active.config.categories.map((c) => (
              <option value={c.key} key={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <select aria-label="Kelompok sasaran" value={group} onChange={(e) => update({ group: e.target.value })}>
            <option value="">Semua kelompok</option>
            {active.config.targetGroups.map((g) => (
              <option value={g.code} key={g.code}>
                {g.label}
              </option>
            ))}
          </select>
          <select aria-label="Urutan" value={sort} onChange={(e) => update({ sort: e.target.value })}>
            <option value="terbaru">Terbaru</option>
            <option value="terlama">Terlama</option>
            <option value="skor_tinggi">Skor tertinggi</option>
            <option value="skor_rendah">Skor terendah</option>
          </select>
          {(q || category || group) && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setParams({})}>
              Reset
            </button>
          )}
        </div>

        {!list.length ? (
          <div className="empty">
            <div className="empty__mark">
              <Inbox size={22} />
            </div>
            <h1>Belum ada evaluasi</h1>
            <p>Evaluasi yang dihitung akan tersimpan di sini.</p>
            <Link className="btn btn--primary" to="/">
              Evaluasi menu
            </Link>
          </div>
        ) : (
          <>
            <div className="row row--between">
              <span className="small muted">{list.length} evaluasi · centang 2–7 untuk dibandingkan</span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={picked.length < 2 || picked.length > 7}
                onClick={() => navigate(`/bandingkan?ids=${picked.join(',')}`)}
              >
                <Columns3 size={14} /> Bandingkan ({picked.length})
              </button>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th />
                    <th>Menu</th>
                    <th>Kelompok</th>
                    {NUTRIENT_META.map((n) => (
                      <th className="num" key={n.key}>
                        {n.label}
                      </th>
                    ))}
                    <th className="num">Skor</th>
                    <th>Kategori</th>
                    <th>Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((e) => (
                    <tr key={e.uuid}>
                      <td>
                        <input type="checkbox" checked={picked.includes(e.uuid)} onChange={() => toggle(e.uuid)} aria-label={`Pilih ${displayName(e)}`} />
                      </td>
                      <td>
                        <Link className="il" to={`/evaluasi/${e.uuid}`}>
                          {displayName(e)}
                        </Link>{' '}
                        {SOURCE_LABEL[e.source] && <span className="chip">{SOURCE_LABEL[e.source]}</span>}
                      </td>
                      <td className="small">{e.groupLabel}</td>
                      {NUTRIENT_META.map((n) => (
                        <td className="num" key={n.key}>
                          {fmt(e.result.percent[n.key], 0)}%
                        </td>
                      ))}
                      <td className="num">
                        <strong>{fmt(e.result.score, 1)}</strong>
                      </td>
                      <td>
                        <CategoryBadge category={e.result.category} label={e.result.categoryLabel} small />
                      </td>
                      <td className="small muted nowrap">{formatDate(e.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {lastPage > 1 && (
              <nav className="pagination" aria-label="Halaman">
                {Array.from({ length: lastPage }, (_, i) => i + 1).map((p) =>
                  p === page ? (
                    <span aria-current="page" key={p}>
                      {p}
                    </span>
                  ) : (
                    <a href="#" key={p} onClick={(ev) => (ev.preventDefault(), update({ page: String(p) }))}>
                      {p}
                    </a>
                  )
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </Page>
  )
}

export function ComparePage() {
  const db = useDB()
  const [params] = useSearchParams()
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean).slice(0, 7)
  const list = ids.map((id) => db.evaluations.find((e) => e.uuid === id)).filter(Boolean) as Evaluation[]

  return (
    <Page
      title="Perbandingan menu"
      description={`${list.length} evaluasi dibandingkan berdampingan.`}
      actions={
        <Link className="btn btn--secondary btn--sm" to="/riwayat">
          Kembali ke riwayat
        </Link>
      }
    >
      {list.length < 2 ? (
        <p className="note">Pilih minimal dua evaluasi di halaman Riwayat untuk dibandingkan.</p>
      ) : (
        <div className="vstack-lg">
          <div className="panel">
            <ScoreBars items={list.map((e) => ({ label: displayName(e), score: e.result.score, category: e.result.category }))} />
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Menu</th>
                  {NUTRIENT_META.map((n) => (
                    <th className="num" key={n.key}>
                      {n.label}
                    </th>
                  ))}
                  <th className="num">Kecukupan</th>
                  <th className="num">Skor</th>
                  <th>Kategori</th>
                  <th>Alasan utama</th>
                </tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.uuid}>
                    <td>
                      <Link className="il" to={`/evaluasi/${e.uuid}`}>
                        {displayName(e)}
                      </Link>
                      <div className="small muted">{e.groupLabel}</div>
                    </td>
                    {NUTRIENT_META.map((n) => (
                      <td className="num" key={n.key}>
                        {fmt(e.values[n.key], 1)} {n.unit}
                        <div className="small muted">{fmt(e.result.percent[n.key], 0)}%</div>
                      </td>
                    ))}
                    <td className="num">{fmt(e.result.stage1.output, 1)}</td>
                    <td className="num">
                      <strong>{fmt(e.result.score, 1)}</strong>
                    </td>
                    <td>
                      <CategoryBadge category={e.result.category} label={e.result.categoryLabel} small />
                    </td>
                    <td className="small">
                      {e.result.reasons
                        .filter((r) => r.severity !== 'catatan')
                        .map((r) => r.text)
                        .join('; ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Page>
  )
}
