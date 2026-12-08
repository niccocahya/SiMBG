/** F-13: simulasi "bagaimana jika" — mesin yang sama dijalankan langsung saat slider digeser. */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { evaluate, membershipSvg, type NutritionValues, type VariableKey } from '../../lib/engine'
import type { Evaluation } from '../../lib/types'
import { fmt, NUTRIENT_META } from '../../lib/format'
import { addEvaluation } from '../../lib/store'
import { SvgHtml, useToast } from '../ui'

export function Simulator({ evaluation: e }: { evaluation: Evaluation }) {
  const config = e.parameterSnapshot
  const original = useMemo(() => {
    const p = {} as NutritionValues
    for (const n of NUTRIENT_META) p[n.key] = Math.round(e.result.percent[n.key] * 10) / 10
    return p
  }, [e])
  const [percent, setPercent] = useState<NutritionValues>(original)
  const navigate = useNavigate()
  const toast = useToast()

  let result = null
  let error = ''
  try {
    result = evaluate(percent, config)
  } catch (err) {
    error = (err as Error).message
  }

  const grams = (n: keyof NutritionValues) => (percent[n] * e.target[n]) / 100
  const changed = NUTRIENT_META.some((n) => Math.abs(percent[n.key] - original[n.key]) >= 0.05)
  const delta = (n: keyof NutritionValues) => {
    const d = percent[n] - original[n]
    return Math.abs(d) < 0.05 ? '' : ` ${d > 0 ? '+' : '−'}${fmt(Math.abs((d * e.target[n]) / 100), 1)}`
  }

  const save = () => {
    try {
      const values = {} as NutritionValues
      for (const n of NUTRIENT_META) values[n.key] = Math.max(n.key === 'kalori' ? 1 : 0, Math.round(grams(n.key) * 1000) / 1000)
      const saved = addEvaluation({
        menuName: `${e.menuName ?? 'Menu'} (simulasi)`,
        groupCode: e.groupCode,
        sex: e.sex,
        values,
        source: 'simulasi',
      })
      navigate(`/evaluasi/${saved.uuid}`)
    } catch (err) {
      toast((err as Error).message, 'destructive')
    }
  }

  return (
    <section className="panel vstack no-print">
      <div className="row row--between">
        <div>
          <h2 className="h2">Simulasi: bagaimana jika menunya diubah?</h2>
          <p className="small muted">
            Geser untuk melihat perubahan skor secara langsung. Hitungan memakai mesin dan parameter yang sama dengan hasil
            di atas.
          </p>
        </div>
        {changed && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPercent(original)}>
            Kembalikan
          </button>
        )}
      </div>

      <div className="sim-grid">
        <div className="vstack">
          {NUTRIENT_META.map((n) => (
            <div className="vstack-sm" key={n.key}>
              <div className="row row--between small">
                <label htmlFor={`sim-${n.key}`}>
                  <strong>{n.label}</strong>
                </label>
                <span className="num">
                  {fmt(grams(n.key), 1)} {n.unit} · {fmt(percent[n.key], 0)}%
                  <span className="muted">{delta(n.key)}</span>
                </span>
              </div>
              <input
                id={`sim-${n.key}`}
                className="slider"
                type="range"
                min={0}
                max={200}
                step={1}
                value={percent[n.key]}
                onChange={(ev) => setPercent({ ...percent, [n.key]: Number(ev.target.value) })}
              />
            </div>
          ))}
        </div>
        <div className="vstack">
          {result && (
            <div className="vstack" data-cat={result.category}>
              <div className="row">
                <div className="score-ring__value">{fmt(result.score, 1)}</div>
                <span className="badge" data-cat={result.category}>
                  {result.categoryLabel}
                </span>
              </div>
              <div className="bar">
                <span style={{ width: `${result.score}%` }} />
              </div>
              <ul className="reasons small">
                {result.reasons.map((reason) => (
                  <li className={`reason reason--${reason.severity}`} key={reason.code}>
                    <span className="reason__text">{reason.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {error && <p className="field__error">{error}</p>}
        </div>
      </div>

      {changed && result && (
        <>
          <div className="charts">
            {(['kalori', 'protein', 'kecukupan', 'lemak', 'serat'] as VariableKey[]).map((key) => (
              <figure className="chart-card" key={key}>
                <figcaption className="chart-card__title">{config.variables[key].label}</figcaption>
                <SvgHtml
                  svg={membershipSvg(config.variables[key], key === 'kecukupan' ? result.stage1.output : percent[key as keyof NutritionValues])}
                />
              </figure>
            ))}
          </div>
          <div className="row">
            <button type="button" className="btn btn--primary btn--sm" onClick={save}>
              Simpan sebagai evaluasi baru
            </button>
            <span className="small muted">Disimpan dengan parameter yang sedang aktif.</span>
          </div>
        </>
      )}
    </section>
  )
}
