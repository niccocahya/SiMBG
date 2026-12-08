/** F-11: rencana menu mingguan. */
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, Info, Plus, TriangleAlert } from 'lucide-react'
import { addWeeklyPlan, deleteWeeklyPlan, setWeeklyDay, useDB } from '../lib/store'
import { displayName, type Evaluation } from '../lib/types'
import { DAY_NAMES, fmt, formatDate } from '../lib/format'
import { CategoryBadge, Page, ScoreBars, confirmDelete, useToast } from '../components/ui'
import { NotFoundPage } from './NotFoundPage'

export function WeeklyIndexPage() {
  const db = useDB()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const create = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return setError('Nama rencana minimal 2 karakter.')
    navigate(`/mingguan/${addWeeklyPlan(name.trim().slice(0, 150)).uuid}`)
  }

  const evalOf = (uuid: string) => db.evaluations.find((e) => e.uuid === uuid)

  return (
    <Page
      title="Menu mingguan"
      description="Susun menu Senin sampai Jumat (atau sampai Minggu) dari evaluasi yang sudah ada, lalu bandingkan skornya."
    >
      <div className="vstack-lg">
        <form onSubmit={create} className="panel row" style={{ padding: 16, alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: '1 1 260px' }}>
            <label className="field__label" htmlFor="name">
              Nama rencana
            </label>
            <input
              className="field__input"
              id="name"
              value={name}
              onChange={(e) => (setName(e.target.value), setError(''))}
              placeholder="Misal: Minggu ke-1 Oktober, SDN 1"
            />
            {error && <span className="field__error">{error}</span>}
          </div>
          <button className="btn btn--primary" type="submit">
            <Plus size={15} /> Buat rencana
          </button>
        </form>

        {!db.weeklyPlans.length ? (
          <div className="empty">
            <div className="empty__mark">
              <CalendarDays size={22} />
            </div>
            <h1>Belum ada rencana mingguan</h1>
            <p>Buat rencana, lalu isi tiap hari dengan evaluasi dari riwayat.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Rencana</th>
                  <th className="num">Hari terisi</th>
                  <th className="num">Rata-rata skor</th>
                  <th>Dibuat</th>
                </tr>
              </thead>
              <tbody>
                {db.weeklyPlans.map((plan) => {
                  const filled = Object.values(plan.days).map(evalOf).filter(Boolean) as Evaluation[]
                  return (
                    <tr key={plan.uuid}>
                      <td>
                        <Link className="il" to={`/mingguan/${plan.uuid}`}>
                          {plan.name}
                        </Link>
                      </td>
                      <td className="num">{filled.length}</td>
                      <td className="num">
                        {filled.length ? fmt(filled.reduce((s, e) => s + e.result.score, 0) / filled.length, 1) : '–'}
                      </td>
                      <td className="small muted">{formatDate(plan.createdAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Page>
  )
}

export function WeeklyShowPage() {
  const { uuid } = useParams()
  const db = useDB()
  const navigate = useNavigate()
  const toast = useToast()
  const plan = db.weeklyPlans.find((p) => p.uuid === uuid)
  if (!plan) return <NotFoundPage />

  const recent = db.evaluations.slice(0, 100)
  const days = Object.entries(plan.days)
    .map(([day, id]) => ({ day: Number(day), evaluation: db.evaluations.find((e) => e.uuid === id) }))
    .filter((d): d is { day: number; evaluation: Evaluation } => !!d.evaluation)
    .sort((a, b) => a.day - b.day)
  const average = days.length ? days.reduce((s, d) => s + d.evaluation.result.score, 0) / days.length : null
  const weakest = days.length ? days.reduce((a, b) => (b.evaluation.result.score < a.evaluation.result.score ? b : a)) : null

  const remove = () => {
    if (!confirmDelete('rencana ini (evaluasinya tetap ada di riwayat)')) return
    deleteWeeklyPlan(plan.uuid)
    toast('Rencana mingguan dihapus.')
    navigate('/mingguan')
  }

  return (
    <Page
      title={plan.name}
      description="Pilih evaluasi dari riwayat untuk setiap hari. Hari Sabtu dan Minggu opsional."
      actions={
        <>
          <Link className="btn btn--secondary btn--sm" to="/mingguan">
            Semua rencana
          </Link>
          <button type="button" className="btn btn--danger btn--sm" onClick={remove}>
            Hapus rencana
          </button>
        </>
      }
    >
      <div className="vstack-lg">
        {days.length > 0 && (
          <>
            <div className="grid-3">
              <div className="panel">
                <div className="small muted">Rata-rata skor minggu ini</div>
                <div className="score-ring__value">{fmt(average, 1)}</div>
                <div className="small muted">{days.length} hari terisi</div>
              </div>
              <div className="panel" style={{ gridColumn: 'span 2' }}>
                <ScoreBars
                  items={days.map((d) => ({ label: DAY_NAMES[d.day], score: d.evaluation.result.score, category: d.evaluation.result.category }))}
                />
              </div>
            </div>
            {weakest && weakest.evaluation.result.score < 65 && (
              <div className="note">
                <TriangleAlert size={16} />
                <span>
                  Hari terlemah: <strong>{DAY_NAMES[weakest.day]}</strong> ({displayName(weakest.evaluation)}, skor{' '}
                  {fmt(weakest.evaluation.result.score, 1)}) —{' '}
                  {weakest.evaluation.result.reasons
                    .filter((r) => r.severity === 'masalah')
                    .map((r) => r.text)
                    .join(', ')}
                  .
                </span>
              </div>
            )}
          </>
        )}

        <div className="week">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => {
            const slot = days.find((x) => x.day === d)
            return (
              <div className="day-card" data-cat={slot?.evaluation.result.category} key={d}>
                <div className="row row--between">
                  <strong>{DAY_NAMES[d]}</strong>
                  {slot && <CategoryBadge category={slot.evaluation.result.category} label={slot.evaluation.result.categoryLabel} small />}
                </div>
                {slot ? (
                  <>
                    <Link className="il" to={`/evaluasi/${slot.evaluation.uuid}`}>
                      {displayName(slot.evaluation)}
                    </Link>
                    <div className="small muted">Skor {fmt(slot.evaluation.result.score, 1)}</div>
                  </>
                ) : (
                  <div className="small muted">Belum diisi</div>
                )}
                <select
                  aria-label={`Pilih menu untuk ${DAY_NAMES[d]}`}
                  style={{ width: '100%' }}
                  value={slot?.evaluation.uuid ?? ''}
                  onChange={(e) => setWeeklyDay(plan.uuid, d, e.target.value || null)}
                >
                  <option value="">{slot ? '— kosongkan —' : '— pilih dari riwayat —'}</option>
                  {recent.map((e) => (
                    <option value={e.uuid} key={e.uuid}>
                      {displayName(e)} ({fmt(e.result.score, 0)})
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </div>
        {!recent.length && (
          <p className="note">
            <Info size={16} />
            <span>
              Riwayat masih kosong.{' '}
              <Link className="il" to="/">
                Evaluasi menu
              </Link>{' '}
              dulu agar bisa dipilih di sini.
            </span>
          </p>
        )}
      </div>
    </Page>
  )
}
