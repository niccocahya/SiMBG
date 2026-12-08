/** F-05: langkah hitung, dibaca dari jejak yang tersimpan. */
import { useState } from 'react'
import { explainMembership, type StageTrace } from '../../lib/engine'
import type { Evaluation } from '../../lib/types'
import { fmt, NUTRIENT_META, ruleLabel, sexLabel } from '../../lib/format'
import { CategoryBadge } from '../ui'

export function Steps({ evaluation: e, open = false }: { evaluation: Evaluation; open?: boolean }) {
  const r = e.result
  const cfg = e.parameterSnapshot
  return (
    <div className="vstack">
      <details className="step" open={open}>
        <summary>1. Ubah ke persen target porsi</summary>
        <div className="step__body vstack">
          <p className="small muted">
            Target porsi = AKG harian {e.groupLabel} ({sexLabel(e.sex)}) × {fmt(cfg.portionPercent)}%. Persen = nilai ÷
            target × 100. Nilai di atas 200% dipotong ke 200% sebelum dihitung.
          </p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Kandungan</th>
                  <th className="num">Nilai</th>
                  <th className="num">Target porsi</th>
                  <th className="num">% target</th>
                </tr>
              </thead>
              <tbody>
                {NUTRIENT_META.map((n) => (
                  <tr key={n.key}>
                    <td>{n.label}</td>
                    <td className="num">
                      {fmt(e.values[n.key])} {n.unit}
                    </td>
                    <td className="num">
                      {fmt(e.target[n.key])} {n.unit}
                    </td>
                    <td className="num">
                      <span className="formula">
                        {fmt(e.values[n.key])} ÷ {fmt(e.target[n.key])} × 100 = {fmt(r.percent[n.key])}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>

      {[r.stage1, r.stage2].map((stage, si) => (
        <StageSteps key={si} stage={stage} index={si} evaluation={e} open={open} />
      ))}
    </div>
  )
}

function StageSteps({ stage, index, evaluation: e, open }: { stage: StageTrace; index: number; evaluation: Evaluation; open: boolean }) {
  const [all, setAll] = useState(false)
  const r = e.result
  const cfg = e.parameterSnapshot
  const active = stage.rules.filter((x) => x.alpha > 0)

  return (
    <>
      <details className="step" open={open}>
        <summary>
          {index === 0 ? '2. Tahap 1: fuzzifikasi kalori dan protein' : '4. Tahap 2: fuzzifikasi lemak, skor kecukupan, dan serat'}
        </summary>
        <div className="step__body vstack">
          <p className="small muted">Trapesium [a, b, c, d]: μ = 0 di a, naik ke 1 di b, tetap 1 sampai c, turun ke 0 di d.</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Variabel</th>
                  <th>Himpunan</th>
                  <th>[a, b, c, d]</th>
                  <th>Perhitungan</th>
                  <th className="num">μ</th>
                </tr>
              </thead>
              <tbody>
                {stage.inputs.flatMap((input) =>
                  input.memberships.map((m, mi) => (
                    <tr className={m.mu > 0 ? 'is-active' : 'is-dim'} key={`${input.variable}-${m.set}`}>
                      <td>
                        {mi === 0 && (
                          <>
                            <strong>{input.label}</strong>
                            <div className="small muted">
                              x = {fmt(input.value)}
                              {input.clipped ? ` (asli ${fmt(input.raw)}, dipotong)` : ''}
                            </div>
                          </>
                        )}
                      </td>
                      <td>{m.label}</td>
                      <td className="nowrap num">[{m.params.map((p) => fmt(p)).join(', ')}]</td>
                      <td>
                        <span className="formula">{explainMembership(input.value, m)}</span>
                      </td>
                      <td className="num">
                        <strong>{fmt(m.mu, 4)}</strong>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <details className="step" open={open}>
        <summary>
          {index === 0 ? '3. Tahap 1: nilai α tiap aturan dan skor kecukupan' : '5. Tahap 2: nilai α tiap aturan dan skor akhir'}
        </summary>
        <div className="step__body vstack">
          <p className="small muted">
            α = min(μ setiap syarat) — operator AND memakai minimum. Keluaran = Σ(α × z) ÷ Σα. {active.length} dari{' '}
            {stage.rules.length} aturan aktif.
          </p>
          <label className="row small no-print">
            <input type="checkbox" checked={all} onChange={(ev) => setAll(ev.target.checked)} /> Tampilkan semua{' '}
            {stage.rules.length} aturan
          </label>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Aturan</th>
                  <th>JIKA</th>
                  <th>min(μ)</th>
                  <th className="num">α</th>
                  <th className="num">z</th>
                  <th className="num">α × z</th>
                </tr>
              </thead>
              <tbody>
                {stage.rules
                  .filter((rule) => all || open || rule.alpha > 0)
                  .map((rule) => (
                    <tr className={rule.alpha > 0 ? 'is-active' : 'is-dim'} key={rule.id}>
                      <td className="nowrap">{rule.id}</td>
                      <td>{ruleLabel(cfg, rule.when)}</td>
                      <td className="nowrap num">min({rule.memberships.map((m) => fmt(m, 2)).join('; ')})</td>
                      <td className="num">{fmt(rule.alpha, 4)}</td>
                      <td className="num">{fmt(rule.z)}</td>
                      <td className="num">{fmt(rule.alphaZ, 4)}</td>
                    </tr>
                  ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>Jumlah</th>
                  <th className="num">Σα = {fmt(stage.sumAlpha, 4)}</th>
                  <th />
                  <th className="num">Σαz = {fmt(stage.sumAlphaZ, 4)}</th>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="formula">
            {index === 0 ? 'Skor kecukupan' : 'Skor akhir'} ={' '}
            {active.map((x) => `${fmt(x.alpha, 4)} × ${fmt(x.z)}`).join(' + ')} ÷ {fmt(stage.sumAlpha, 4)} ={' '}
            <strong>{fmt(stage.output, 2)}</strong>
          </p>
          {index === 1 && (
            <p className="small">
              Kategori: skor {fmt(r.score, 2)} → <CategoryBadge category={r.category} label={r.categoryLabel} small />{' '}
              <span className="muted">
                ({cfg.categories.map((c, i) => (i === 0 ? c.label : `${fmt(c.min)} ≤ ${c.label}`)).join(' < ')})
              </span>
            </p>
          )}
        </div>
      </details>
    </>
  )
}
