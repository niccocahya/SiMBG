/** F-04: skor, kategori, alasan, dan saran. */
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { EvaluationResult } from '../../lib/engine'
import { fmt } from '../../lib/format'
import { CategoryBadge, Disclaimer } from '../ui'

const HEADLINE = {
  sangat_layak: 'Kandungan gizi menu cukup dan seimbang.',
  layak: 'Menu layak, masih bisa diperbaiki sedikit.',
  perlu_perbaikan: 'Menu perlu diperbaiki sebelum disajikan.',
  tidak_layak: 'Menu belum memenuhi kebutuhan gizi.',
}

export function Summary({ result: r }: { result: EvaluationResult }) {
  return (
    <div className="panel vstack" data-cat={r.category}>
      <div className="score-card">
        <div className="score-ring" style={{ ['--p' as string]: Math.max(0, Math.min(100, r.score)) }}>
          <div className="score-ring__inner">
            <div>
              <div className="score-ring__value">{fmt(r.score, 1)}</div>
              <div className="score-ring__max">dari 100</div>
            </div>
          </div>
        </div>
        <div className="vstack-sm">
          <CategoryBadge category={r.category} label={r.categoryLabel} />
          <div className="h2">{HEADLINE[r.category]}</div>
          <div className="small muted">
            Skor kecukupan energi-protein (tahap 1): <strong>{fmt(r.stage1.output, 1)}</strong>
          </div>
          <div>
            <div className="scale">
              <div data-cat="tidak_layak" />
              <div data-cat="perlu_perbaikan" />
              <div data-cat="layak" />
              <div data-cat="sangat_layak" />
            </div>
            <div className="scale-labels">
              <span>0</span>
              <span>40</span>
              <span>65</span>
              <span>85</span>
            </div>
          </div>
        </div>
      </div>

      <div className="section__header">
        <h2 className="section__title">Alasan</h2>
      </div>
      <ul className="reasons">
        {r.reasons.map((reason) => (
          <li className={`reason reason--${reason.severity}`} key={reason.code}>
            <span className="reason__icon">
              {reason.severity === 'baik' ? (
                <CircleCheck size={18} />
              ) : reason.severity === 'masalah' ? (
                <CircleAlert size={18} />
              ) : (
                <Info size={18} />
              )}
            </span>
            <div>
              <div className="reason__text">{reason.text}</div>
              {reason.suggestion && reason.severity === 'masalah' && (
                <div className="reason__hint">Saran: {reason.suggestion}</div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Disclaimer />
    </div>
  )
}
