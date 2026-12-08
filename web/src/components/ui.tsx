/** Komponen kecil yang dipakai di banyak halaman. */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { BadgeCheck, CircleAlert, CircleCheck, CircleX, Info, Moon, Sun, TriangleAlert } from 'lucide-react'
import type { CategoryKey } from '../lib/engine'
import { fmt } from '../lib/format'

/* ---------- Kerangka halaman: judul + deskripsi + tombol aksi ---------- */

export function Page(props: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    document.title = `${props.title} · SI-MBG`
  }, [props.title])
  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{props.title}</h1>
          {props.description && <p className="page__description">{props.description}</p>}
        </div>
        {props.actions && <div className="page__actions">{props.actions}</div>}
      </header>
      {props.children}
    </div>
  )
}

/* ---------- Lencana kategori ---------- */

const CATEGORY_ICON = {
  sangat_layak: BadgeCheck,
  layak: CircleCheck,
  perlu_perbaikan: TriangleAlert,
  tidak_layak: CircleX,
}

export function CategoryBadge({ category, label, small }: { category: CategoryKey; label: string; small?: boolean }) {
  const Icon = CATEGORY_ICON[category] ?? CircleX
  return (
    <span className={`badge ${small ? 'badge--sm' : ''}`} data-cat={category}>
      <Icon size={small ? 12 : 14} />
      {label}
    </span>
  )
}

/* ---------- Pernyataan wajib PRD ---------- */

export function Disclaimer() {
  return (
    <p className="disclaimer">
      <Info size={15} />
      <span>
        Hasil ini adalah <strong>alat bantu keputusan, bukan penilaian atau sertifikasi resmi</strong> program Makan
        Bergizi Gratis. Harga, keamanan pangan, gula, natrium, vitamin, dan mineral tidak dinilai.
      </span>
    </p>
  )
}

/* ---------- Grafik batang skor ---------- */

export function ScoreBars({ items }: { items: { label: string; score: number; category: string }[] }) {
  return (
    <div role="img" aria-label={`Grafik batang skor: ${items.map((i) => `${i.label} ${fmt(i.score, 1)}`).join(', ')}`}>
      <div className="bars">
        {items.map((item, i) => (
          <div className="bars__col" data-cat={item.category} key={i}>
            <span className="small num">
              <strong>{fmt(item.score, 0)}</strong>
            </span>
            <div className="bars__bar" style={{ height: `${Math.max(2, item.score)}%` }} />
          </div>
        ))}
      </div>
      <div className="bars__labels">
        {items.map((item, i) => (
          <div title={item.label} key={i}>
            {item.label}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Grafik fungsi keanggotaan: SVG dibuat oleh mesin fuzzy (chart.ts), label sudah di-escape. */
export const SvgHtml = ({ svg }: { svg: string }) => <div dangerouslySetInnerHTML={{ __html: svg }} />

/* ---------- Tombol tema terang/gelap ---------- */

export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'light')
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.setAttribute('data-theme', next)
    try {
      localStorage.setItem('simbg:theme', next)
    } catch {
      // abaikan
    }
  }
  const label = theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'
  return (
    <button type="button" className="iconbtn" aria-label={label} title={label} onClick={toggle}>
      <Sun size={16} className="themetoggle__icon themetoggle__icon--sun" />
      <Moon size={16} className="themetoggle__icon themetoggle__icon--moon" />
    </button>
  )
}

/* ---------- Notifikasi singkat (pengganti flash message) ---------- */

type Toast = { id: number; text: string; variant: 'success' | 'destructive' }
const ToastCtx = createContext<(text: string, variant?: Toast['variant']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const show = useCallback((text: string, variant: Toast['variant'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, variant }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="flash-container">
        {toasts.map((t) => (
          <div key={t.id} role="alert" className={`alert alert--${t.variant}`}>
            <span className="alert__icon">
              {t.variant === 'destructive' ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
            </span>
            <div className="alert__body">
              <div className="alert__title">{t.text}</div>
            </div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/** Konfirmasi sederhana sebelum menghapus. */
export const confirmDelete = (what: string) => window.confirm(`Hapus ${what}?`)
