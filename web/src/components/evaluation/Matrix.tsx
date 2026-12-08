/** F-16: tabel aturan seperti di PRD; sel aturan yang aktif diwarnai sesuai α. */
import type { EvaluationResult, FuzzyConfig, RuleTrace } from '../../lib/engine'
import { fmt } from '../../lib/format'

function Cell({ rule }: { rule?: RuleTrace }) {
  const active = !!rule && rule.alpha > 0
  return (
    <td className={active ? 'is-active' : ''} style={{ ['--alpha' as string]: rule ? rule.alpha : 0 }}>
      {rule ? fmt(rule.z) : '–'}
      {active && <small>α {fmt(rule!.alpha, 2)}</small>}
    </td>
  )
}

export function Matrix({ result, config }: { result: EvaluationResult; config: FuzzyConfig }) {
  const v = config.variables
  const r1 = result.stage1.rules
  const r2 = result.stage2.rules
  return (
    <div className="grid-2">
      <div className="vstack-sm">
        <div className="h3">Tahap 1 · kalori × protein → skor kecukupan</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="matrix">
            <thead>
              <tr>
                <th>Kalori \ Protein</th>
                {v.protein.sets.map((ps) => (
                  <th scope="col" key={ps.key}>
                    {ps.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {v.kalori.sets.map((ks) => (
                <tr key={ks.key}>
                  <th scope="row">{ks.label}</th>
                  {v.protein.sets.map((ps) => (
                    <Cell key={ps.key} rule={r1.find((x) => x.when.kalori === ks.key && x.when.protein === ps.key)} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="vstack-sm">
        <div className="h3">Tahap 2 · lemak × kecukupan × serat → skor akhir</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="matrix">
            <thead>
              <tr>
                <th>Lemak · Kecukupan</th>
                {v.serat.sets.map((ss) => (
                  <th scope="col" key={ss.key}>
                    Serat {ss.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {v.lemak.sets.flatMap((ls) =>
                v.kecukupan.sets.map((cs) => (
                  <tr key={`${ls.key}-${cs.key}`}>
                    <th scope="row">
                      {ls.label} · {cs.label}
                    </th>
                    {v.serat.sets.map((ss) => (
                      <Cell
                        key={ss.key}
                        rule={r2.find((x) => x.when.lemak === ls.key && x.when.kecukupan === cs.key && x.when.serat === ss.key)}
                      />
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
