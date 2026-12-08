/** F-04, F-05, F-06, F-12, F-13: halaman hasil evaluasi. */
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FileSpreadsheet, History, Pencil, Plus, Printer, Trash2 } from 'lucide-react'
import { NUTRIENTS, toCsv } from '../lib/engine'
import { activeSet, addEvaluation, deleteEvaluation, useDB } from '../lib/store'
import { displayName, type Evaluation } from '../lib/types'
import { downloadText, formatDate, sexLabel } from '../lib/format'
import { Page, confirmDelete, useToast } from '../components/ui'
import { Summary } from '../components/evaluation/Summary'
import { Nutrients } from '../components/evaluation/Nutrients'
import { Charts } from '../components/evaluation/Charts'
import { Matrix } from '../components/evaluation/Matrix'
import { Steps } from '../components/evaluation/Steps'
import { Simulator } from '../components/evaluation/Simulator'
import { NotFoundPage } from './NotFoundPage'

/** CSV satu evaluasi lengkap dengan jejak hitung (sama dengan versi AdonisJS). */
function evaluationCsv(e: Evaluation) {
  const r = e.result
  const rows: unknown[][] = [
    ['Menu', displayName(e)],
    ['Kelompok sasaran', e.groupLabel],
    ['Parameter', e.parameterSetName],
    ['Dibuat', e.createdAt],
    [],
    ['Kandungan', 'Nilai', 'Target porsi', '% target'],
    ...NUTRIENTS.map((n) => [n, e.values[n], e.target[n], r.percent[n]]),
    [],
    ['Tahap', 'Variabel', 'Himpunan', 'μ'],
    ...[r.stage1, r.stage2].flatMap((stage, si) =>
      stage.inputs.flatMap((input) => input.memberships.map((m) => [si + 1, input.label, m.label, m.mu]))
    ),
    [],
    ['Tahap', 'Aturan', 'Kondisi', 'α', 'z', 'α×z'],
    ...[r.stage1, r.stage2].flatMap((stage, si) =>
      stage.rules
        .filter((rule) => rule.alpha > 0)
        .map((rule) => [
          si + 1,
          rule.id,
          Object.entries(rule.when)
            .map(([k, v]) => `${k}=${v}`)
            .join(' & '),
          rule.alpha,
          rule.z,
          rule.alphaZ,
        ])
    ),
    [],
    ['Skor kecukupan', r.stage1.output],
    ['Skor akhir', r.score],
    ['Kategori', r.categoryLabel],
    ['Alasan', r.reasons.map((x) => x.text).join('; ')],
    ['Catatan', 'Alat bantu keputusan, bukan penilaian atau sertifikasi resmi program MBG.'],
  ]
  return toCsv(['Evaluasi Kelayakan Gizi Menu MBG', ''], rows)
}

export function ResultPage() {
  const { uuid } = useParams()
  const db = useDB()
  const navigate = useNavigate()
  const toast = useToast()
  const e = db.evaluations.find((x) => x.uuid === uuid)

  // Saat dicetak, buka semua langkah hitung agar ikut tercetak
  useEffect(() => {
    const openAll = () => document.querySelectorAll('details').forEach((d) => (d.open = true))
    window.addEventListener('beforeprint', openAll)
    return () => window.removeEventListener('beforeprint', openAll)
  }, [])

  if (!e) return <NotFoundPage />

  const active = activeSet(db)
  const outdated = JSON.stringify(e.parameterSnapshot) !== JSON.stringify(active.config)

  const recompute = () => {
    try {
      const fresh = addEvaluation({
        menuName: e.menuName,
        groupCode: active.config.targetGroups.some((g) => g.code === e.groupCode) ? e.groupCode : active.config.targetGroups[0].code,
        sex: e.sex,
        values: e.values,
        items: e.items,
        source: 'hitung_ulang',
      })
      navigate(`/evaluasi/${fresh.uuid}`)
    } catch (err) {
      toast((err as Error).message, 'destructive')
    }
  }

  const remove = () => {
    if (!confirmDelete('evaluasi ini dari riwayat')) return
    deleteEvaluation(e.uuid)
    toast('Evaluasi dihapus dari riwayat.')
    navigate('/riwayat')
  }

  return (
    <Page
      title={displayName(e)}
      description={`${e.groupLabel} · ${sexLabel(e.sex)} · ${formatDate(e.createdAt)} · parameter "${e.parameterSetName}"`}
      actions={
        <>
          <Link className="btn btn--secondary btn--sm" to={`/?dari=${e.uuid}`}>
            <Pencil size={14} /> Ubah input
          </Link>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => window.print()}>
            <Printer size={14} /> Cetak / PDF
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => downloadText(`evaluasi-${e.uuid.slice(0, 8)}.csv`, evaluationCsv(e), 'text/csv;charset=utf-8')}
          >
            <FileSpreadsheet size={14} /> CSV
          </button>
          <Link className="btn btn--primary btn--sm" to="/">
            <Plus size={14} /> Evaluasi baru
          </Link>
        </>
      }
    >
      <div className="vstack-lg">
        {outdated && (
          <div className="note no-print">
            <History size={16} />
            <div className="vstack-sm">
              <span>
                Evaluasi ini memakai parameter <strong>{e.parameterSetName}</strong> saat dibuat, berbeda dengan parameter
                aktif sekarang (<strong>{active.name}</strong>). Hasil di bawah tetap dihitung dengan parameter lama.
              </span>
              <div>
                <button type="button" className="btn btn--secondary btn--sm" onClick={recompute}>
                  Hitung ulang dengan parameter sekarang
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <Summary result={e.result} />
          <div className="vstack">
            <div className="h2">Kandungan gizi per porsi</div>
            <Nutrients evaluation={e} />
          </div>
        </div>

        <Simulator evaluation={e} key={e.uuid} />

        <section className="vstack">
          <h2 className="h2">Grafik fungsi keanggotaan</h2>
          <Charts result={e.result} config={e.parameterSnapshot} />
        </section>

        <section className="vstack">
          <h2 className="h2">Tabel aturan yang aktif</h2>
          <Matrix result={e.result} config={e.parameterSnapshot} />
        </section>

        <section className="vstack">
          <h2 className="h2">Langkah perhitungan</h2>
          <Steps evaluation={e} />
        </section>

        <div className="no-print">
          <button type="button" className="btn btn--danger btn--sm" onClick={remove}>
            <Trash2 size={14} /> Hapus dari riwayat
          </button>
        </div>
      </div>
    </Page>
  )
}
