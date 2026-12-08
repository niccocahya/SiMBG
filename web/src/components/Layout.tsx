/**
 * Tata letak bergaya portal pemerintahan: top bar + ticker, header logo +
 * banner foto, menu gelap, sidebar widget, footer. Sama dengan versi AdonisJS.
 */
import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Calendar, GraduationCap, House, Search } from 'lucide-react'
import { activeSet, useDB } from '../lib/store'
import { displayName } from '../lib/types'
import { fmt, formatDate } from '../lib/format'
import { SideAds } from './SideAds'
import { ThemeToggle } from './ui'

export const NAV = [
  { label: 'Evaluasi', to: '/', end: true },
  { label: 'Riwayat', to: '/riwayat' },
  { label: 'Menu mingguan', to: '/mingguan' },
  { label: 'Bahan pangan', to: '/bahan' },
  { label: 'Parameter', to: '/parameter' },
  { label: 'Uji pakar', to: '/uji-pakar' },
  { label: 'Tentang metode', to: '/tentang' },
]

export function Layout({ sidebar = true }: { sidebar?: boolean }) {
  const db = useDB()
  const active = activeSet(db)
  const latest = db.evaluations.slice(0, 5)
  const navigate = useNavigate()
  const location = useLocation()
  const [q, setQ] = useState('')
  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })

  const search = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/riwayat?q=${encodeURIComponent(q)}`)
  }

  const cats = active.config.categories

  return (
    <>
      <SideAds />
      <div className="site">
        {/* Top bar: tanggal + ticker evaluasi terbaru */}
        <div className="site-topbar">
          <span className="site-topbar__date">{today}</span>
          <span className="site-topbar__label">Evaluasi terbaru</span>
          <div className="ticker" aria-label="Evaluasi terbaru">
            {latest.length ? (
              <div className="ticker__track">
                {[1, 2].flatMap((round) =>
                  latest.map((e) => (
                    <Link
                      to={`/evaluasi/${e.uuid}`}
                      key={`${round}-${e.uuid}`}
                      aria-hidden={round === 2 || undefined}
                      tabIndex={round === 2 ? -1 : undefined}
                    >
                      {displayName(e)} — {fmt(e.result.score, 0)} ({e.result.categoryLabel})
                    </Link>
                  ))
                )}
              </div>
            ) : (
              <span className="ticker__empty">Belum ada evaluasi. Mulai dari menu Evaluasi.</span>
            )}
          </div>
          <ThemeToggle />
        </div>

        {/* Header: logo + nama, banner foto di kanan */}
        <header className="site-header">
          <Link to="/" className="site-brand" aria-label="SI-MBG, ke halaman evaluasi">
            <img className="site-brand__logo" src="/images/logo-bgn.png" alt="Logo Badan Gizi Nasional" width={76} height={76} />
            <span className="site-brand__text">
              <span className="site-brand__name">SI-MBG</span>
              <span className="site-brand__tag">Sistem Evaluasi Kelayakan Gizi Menu</span>
            </span>
          </Link>
          <div className="site-banner">
            {/* Foto resmi 2024 (domain publik, Kemensetneg), latar dihapus */}
            <figure className="site-banner__person site-banner__person--left">
              <img src="/images/presiden.png" alt="Prabowo Subianto, Presiden Republik Indonesia" width={344} height={420} />
              <figcaption>
                <strong>Prabowo Subianto</strong>
                <span>Presiden RI</span>
              </figcaption>
            </figure>
            <div className="site-banner__text">
              <span className="site-banner__eyebrow">Program Makan Bergizi Gratis</span>
              <span className="site-banner__title">Menu Bergizi, Seimbang, Layak</span>
              <span className="site-banner__sub">Penilaian kalori · protein · lemak · serat dengan Fuzzy Sugeno</span>
            </div>
            <figure className="site-banner__person site-banner__person--right">
              <img src="/images/wapres.png" alt="Gibran Rakabuming Raka, Wakil Presiden Republik Indonesia" width={343} height={420} />
              <figcaption>
                <strong>Gibran Rakabuming Raka</strong>
                <span>Wakil Presiden RI</span>
              </figcaption>
            </figure>
          </div>
        </header>

        {/* Menu utama */}
        <nav className="site-nav" aria-label="Navigasi utama">
          <Link className={`site-nav__home ${location.pathname === '/' ? 'is-active' : ''}`} to="/" aria-label="Beranda">
            <House size={22} />
          </Link>
          <div className="site-nav__menu">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="site-nav__item">
                {item.label}
              </NavLink>
            ))}
          </div>
          <form className="site-nav__search" onSubmit={search} role="search">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu di riwayat" aria-label="Cari menu di riwayat" />
            <button type="submit" aria-label="Cari">
              <Search size={16} />
            </button>
          </form>
        </nav>

        <div className={`site-content ${sidebar ? 'has-sidebar' : ''}`}>
          <main className="site-main">
            <Outlet />
          </main>

          {sidebar && (
            <aside className="site-sidebar" aria-label="Informasi tambahan">
              <section className="widget">
                <h2 className="widget-title">
                  <span>Evaluasi Terbaru</span>
                </h2>
                {latest.length ? (
                  <>
                    <ul className="widget-list">
                      {latest.map((e) => (
                        <li key={e.uuid}>
                          <Link to={`/evaluasi/${e.uuid}`} className="widget-post">
                            <span className="widget-post__score" data-cat={e.result.category}>
                              {fmt(e.result.score, 0)}
                            </span>
                            <span>
                              <span className="widget-post__title">{displayName(e)}</span>
                              <span className="widget-post__meta">
                                <Calendar size={12} />
                                {formatDate(e.createdAt)}
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link className="widget-more" to="/riwayat">
                      Lihat semua riwayat »
                    </Link>
                  </>
                ) : (
                  <p className="small muted">Belum ada evaluasi.</p>
                )}
              </section>

              <section className="widget">
                <h2 className="widget-title">
                  <span>Skala Kategori</span>
                </h2>
                <ul className="widget-scale">
                  {cats.map((c, i) => (
                    <li data-cat={c.key} key={c.key}>
                      <span className="widget-scale__dot" />
                      <span>{c.label}</span>
                      <span className="num">
                        {i === cats.length - 1 ? `≥ ${fmt(c.min)}` : `${fmt(c.min)}–${fmt(cats[i + 1].min)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="widget">
                <h2 className="widget-title">
                  <span>Parameter Aktif</span>
                </h2>
                <p className="small">
                  <strong>{active.name}</strong>
                </p>
                <p className="small muted">
                  Target per porsi {fmt(active.config.portionPercent)}% AKG harian · 9 + 27 aturan
                </p>
                <Link className="widget-more" to={`/parameter/${active.id}`}>
                  Lihat parameter »
                </Link>
              </section>

              <section className="widget">
                <h2 className="widget-title">
                  <span>Tautan Cepat</span>
                </h2>
                <div className="widget-links">
                  <Link to="/">Evaluasi menu baru</Link>
                  <Link to="/mingguan">Susun menu mingguan</Link>
                  <Link to="/uji-pakar">Uji kesesuaian pakar</Link>
                  <Link to="/tentang">Cara kerja Fuzzy Sugeno</Link>
                </div>
              </section>
            </aside>
          )}
        </div>

        <footer className="site-footer">
          <div className="site-footer__widgets">
            <div className="site-footer__brand">
              <img src="/images/logo-bgn.png" alt="" width={54} height={54} />
              <p>
                <strong>SI-MBG</strong> — alat bantu menilai kecukupan dan keseimbangan gizi satu porsi menu Makan
                Bergizi Gratis dengan Fuzzy Sugeno dua tahap.
              </p>
            </div>
            <div>
              <h2 className="site-footer__title">Menu</h2>
              <ul>
                {NAV.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="site-footer__title">Pernyataan</h2>
              <p>
                Hasil evaluasi adalah alat bantu keputusan, bukan penilaian atau sertifikasi resmi program MBG. Data
                tersimpan di browser ini saja dan tidak dikirim ke server mana pun.
              </p>
            </div>
          </div>
          <div className="site-footer__bottom">
            <p>Copyright © {new Date().getFullYear()} SI-MBG · Proyek akademik</p>
            <p className="small">
              <GraduationCap size={12} style={{ verticalAlign: '-2px' }} /> Tidak berafiliasi dengan Badan Gizi
              Nasional; logo dipakai sebagai identitas program.
            </p>
          </div>
        </footer>
      </div>
    </>
  )
}
