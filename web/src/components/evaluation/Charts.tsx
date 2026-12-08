/** F-06: grafik fungsi keanggotaan dengan penanda nilai input. */
import { membershipSvg, type EvaluationResult, type FuzzyConfig, type VariableKey } from '../../lib/engine'
import { fmt } from '../../lib/format'
import { SvgHtml } from '../ui'

export function Charts({ result: r, config }: { result: EvaluationResult; config: FuzzyConfig }) {
  const items: { key: VariableKey; value: number; unit: string }[] = [
    { key: 'kalori', value: r.percent.kalori, unit: '%' },
    { key: 'protein', value: r.percent.protein, unit: '%' },
    { key: 'kecukupan', value: r.stage1.output, unit: '' },
    { key: 'lemak', value: r.percent.lemak, unit: '%' },
    { key: 'serat', value: r.percent.serat, unit: '%' },
  ]
  return (
    <div className="charts">
      {items.map((item) => (
        <figure className="chart-card" key={item.key}>
          <figcaption className="chart-card__title">
            <span>
              {config.variables[item.key].label}
              {item.key === 'kecukupan' ? ' (tahap 2)' : ''}
            </span>
            <span className="num muted">
              {fmt(item.value, 1)}
              {item.unit}
            </span>
          </figcaption>
          <SvgHtml svg={membershipSvg(config.variables[item.key], item.value)} />
        </figure>
      ))}
    </div>
  )
}
