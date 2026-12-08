/**
 * Banner kampanye program pemerintah di ruang kosong kiri-kanan layar lebar.
 * Kiri bergulir naik, kanan bergulir turun (animasi di theme.css). Pesan
 * sengaja umum: tanpa nomor, tautan luar, atau angka.
 */
import { Baby, HeartPulse, Salad, Utensils, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Ad {
  theme: string
  Icon: LucideIcon
  eyebrow: string
  title: string
  text: string
  cta: string
  to: string
  logo?: boolean
  plate?: boolean
}

const LEFT: Ad[] = [
  {
    theme: 'mbg',
    Icon: Utensils,
    eyebrow: 'Program Prioritas',
    title: 'Makan Bergizi Gratis',
    text: 'Gizi seimbang setiap hari untuk generasi sehat menuju Indonesia Emas 2045.',
    cta: 'Pelajari metode',
    to: '/tentang',
    logo: true,
  },
  {
    theme: 'piring',
    Icon: Salad,
    eyebrow: 'Pedoman Gizi Seimbang',
    title: 'Isi Piringku',
    text: 'Setengah piring sayur dan buah, setengahnya lagi makanan pokok dan lauk pauk.',
    cta: 'Cek menu',
    to: '/',
    plate: true,
  },
]

const RIGHT: Ad[] = [
  {
    theme: 'germas',
    Icon: HeartPulse,
    eyebrow: 'Gerakan Masyarakat Hidup Sehat',
    title: 'GERMAS',
    text: 'Makan sayur dan buah, aktif bergerak, dan periksa kesehatan secara rutin.',
    cta: 'Susun menu',
    to: '/mingguan',
  },
  {
    theme: 'stunting',
    Icon: Baby,
    eyebrow: 'Bersama Cegah',
    title: 'Stunting',
    text: 'Protein hewani dan gizi cukup sejak dini untuk tumbuh kembang anak yang optimal.',
    cta: 'Hitung gizi',
    to: '/',
  },
]

function AdCard({ ad, copy }: { ad: Ad; copy: number }) {
  const hidden = copy > 1 // salinan ke-2 dan ke-3 hanya untuk efek gulir tanpa putus
  return (
    <div className={`side-ad side-ad--${ad.theme}`} aria-hidden={hidden || undefined}>
      <span className="side-ad__label">Info Program</span>
      <div className="side-ad__body">
        <span className="side-ad__icon">
          <ad.Icon size={26} />
        </span>
        <span className="side-ad__eyebrow">{ad.eyebrow}</span>
        <strong className="side-ad__title">{ad.title}</strong>
        {ad.plate && (
          <span className="side-ad__plate" aria-hidden="true">
            <span className="q q--sayur" />
            <span className="q q--buah" />
            <span className="q q--pokok" />
            <span className="q q--lauk" />
          </span>
        )}
        <span className="side-ad__text">{ad.text}</span>
        <Link className="side-ad__cta" to={ad.to} tabIndex={hidden ? -1 : undefined}>
          {ad.cta} »
        </Link>
        {ad.logo && <img className="side-ad__logo" src="/images/logo-bgn.png" alt="" width={40} height={40} />}
      </div>
    </div>
  )
}

export function SideAds() {
  return (
    <>
      {[
        { side: 'left', ads: LEFT },
        { side: 'right', ads: RIGHT },
      ].map(({ side, ads }) => (
        <aside className={`side-ads side-ads--${side}`} aria-label="Informasi program pemerintah" key={side}>
          <div className="side-ads__track">
            {[1, 2, 3].flatMap((copy) => ads.map((ad) => <AdCard ad={ad} copy={copy} key={`${copy}-${ad.theme}`} />))}
          </div>
        </aside>
      ))}
    </>
  )
}
