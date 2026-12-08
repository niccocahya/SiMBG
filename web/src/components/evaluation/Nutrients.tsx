/** Tabel kandungan gizi: nilai, target, persen, himpunan yang aktif. */
import type { Evaluation } from '../../lib/types'
import { fmt, NUTRIENT_META } from '../../lib/format'

export function Nutrients({ evaluation: e }: { evaluation: Evaluation }) {
  const r = e.result
  const traces = {
    kalori: r.stage1.inputs[0],
    protein: r.stage1.inputs[1],
    lemak: r.stage2.inputs[0],
    serat: r.stage2.inputs[2],
  }

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Kandungan</th>
              <th className="num">Per porsi</th>
              <th className="num">Target porsi</th>
              <th className="num">% target</th>
              <th>Masuk himpunan</th>
            </tr>
          </thead>
          <tbody>
            {NUTRIENT_META.map((n) => (
              <tr key={n.key}>
                <td>{n.label}</td>
                <td className="num">
                  {fmt(e.values[n.key], 1)} {n.unit}
                </td>
                <td className="num">
                  {fmt(e.target[n.key], 1)} {n.unit}
                </td>
                <td className="num">
                  <strong>{fmt(r.percent[n.key], 1)}%</strong>
                </td>
                <td className="small">
                  {traces[n.key].memberships
                    .filter((m) => m.mu > 0)
                    .map((m) => `${m.label} ${fmt(m.mu, 2)}`)
                    .join(', ')}{' '}
                  {traces[n.key].clipped && <span className="chip chip--warn">dipotong ke {fmt(traces[n.key].value)}%</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {e.items && e.items.length > 0 && (
        <details className="step">
          <summary>Rincian bahan ({e.items.length})</summary>
          <div className="step__body">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Bahan</th>
                    <th className="num">Berat</th>
                    <th className="num">Kalori</th>
                    <th className="num">Protein</th>
                    <th className="num">Lemak</th>
                    <th className="num">Serat</th>
                  </tr>
                </thead>
                <tbody>
                  {e.items.map((item, i) => (
                    <tr key={i}>
                      <td>{item.name}</td>
                      <td className="num">{fmt(item.grams)} g</td>
                      <td className="num">{fmt(item.kalori, 1)}</td>
                      <td className="num">{fmt(item.protein, 1)}</td>
                      <td className="num">{fmt(item.lemak, 1)}</td>
                      <td className="num">{item.serat === null ? 'tidak ada data' : fmt(item.serat, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      )}
    </>
  )
}
