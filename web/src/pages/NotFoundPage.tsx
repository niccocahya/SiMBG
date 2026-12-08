import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Halaman tidak ditemukan · SI-MBG'
  }, [])
  return (
    <div className="empty">
      <div className="empty__mark">
        <SearchX size={22} />
      </div>
      <h1>Halaman tidak ditemukan</h1>
      <p>Evaluasi atau halaman yang dicari tidak ada, sudah dihapus, atau tersimpan di browser lain.</p>
      <Link className="btn btn--primary" to="/">
        Mulai evaluasi baru
      </Link>
    </div>
  )
}
