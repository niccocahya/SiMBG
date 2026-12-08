/** F-15: penjelasan metode, membaca parameter yang sedang aktif. */
import { Link } from 'react-router-dom'
import { membershipSvg, portionTarget, type VariableKey } from '../lib/engine'
import { activeSet, resetAll, useDB } from '../lib/store'
import { fmt, NUTRIENT_META } from '../lib/format'
import { Disclaimer, Page, SvgHtml, useToast } from '../components/ui'

const KEYS: VariableKey[] = ['kalori', 'protein', 'kecukupan', 'lemak', 'serat']

export function AboutPage() {
  const db = useDB()
  const toast = useToast()
  const active = activeSet(db)
  const config = active.config
  const v = config.variables
  const cats = config.categories

  return (
    <Page
      title="Tentang metode"
      description={`Cara SI-MBG menilai kelayakan gizi menu. Angka di halaman ini dibaca langsung dari parameter yang sedang aktif: "${active.name}".`}
    >
      <div className="vstack-lg">
        <section className="panel vstack">
          <h2 className="h2">Ringkasnya</h2>
          <ol className="vstack-sm" style={{ paddingLeft: 20 }}>
            <li>Pengguna mengisi kalori, protein, lemak, dan serat satu porsi menu (atau memilih bahan dari tabel komposisi pangan).</li>
            <li>
              Setiap nilai diubah menjadi <strong>persen target porsi</strong> = AKG harian kelompok sasaran × {fmt(config.portionPercent)}%.
            </li>
            <li>
              <strong>Tahap 1</strong> (9 aturan): kalori dan protein menghasilkan <strong>skor kecukupan</strong> 0–100.
            </li>
            <li>
              <strong>Tahap 2</strong> (27 aturan): skor kecukupan, lemak, dan serat menghasilkan <strong>skor kelayakan</strong> 0–100.
            </li>
            <li>
              Skor akhir dipetakan ke kategori:{' '}
              {cats.map((c, i) => (i === 0 ? `${c.label} (< ${fmt(cats[1].min)})` : `${c.label} (≥ ${fmt(c.min)})`)).join(', ')}.
            </li>
          </ol>
          <p className="small muted">
            Dua tahap dipakai agar jumlah aturan 9 + 27 = 36, bukan 3⁴ = 81. Sugeno orde nol dipilih karena keluarannya angka
            tegas, sehingga skor dihitung dengan rata-rata terbobot tanpa defuzzifikasi centroid.
          </p>
          <p className="formula">
            α<sub>i</sub> = min(μ<sub>A</sub>(x₁), μ<sub>B</sub>(x₂), …) &nbsp;&nbsp;&nbsp; z = Σ α<sub>i</sub> z<sub>i</sub> / Σ α<sub>i</sub>
          </p>
        </section>

        <section className="vstack">
          <h2 className="h2">Target per porsi ({fmt(config.portionPercent)}% AKG, rata-rata L/P)</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Kelompok sasaran</th>
                  {NUTRIENT_META.map((n) => (
                    <th className="num" key={n.key}>
                      {n.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {config.targetGroups.map((g) => {
                  const t = portionTarget(config, g.code, 'avg')
                  return (
                    <tr key={g.code}>
                      <td>{g.label}</td>
                      {NUTRIENT_META.map((n) => (
                        <td className="num" key={n.key}>
                          {fmt(t[n.key], 1)} {n.unit}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="vstack">
          <h2 className="h2">Himpunan fuzzy</h2>
          <div className="charts">
            {KEYS.map((key) => (
              <figure className="chart-card" key={key}>
                <figcaption className="chart-card__title">
                  <span>{v[key].label}</span>
                  <span className="small muted">{v[key].sets.map((s) => `${s.label} [${s.params.join(', ')}]`).join(' · ')}</span>
                </figcaption>
                <SvgHtml svg={membershipSvg(v[key], null)} />
              </figure>
            ))}
          </div>
          <p className="small muted">Serat tidak punya himpunan "berlebih" karena serat di atas target tidak dianggap masalah untuk satu porsi.</p>
        </section>

        <section className="panel vstack">
          <h2 className="h2">Prinsip aturan tahap 2</h2>
          <ul className="vstack-sm" style={{ paddingLeft: 20 }}>
            <li>Skor kecukupan Rendah selalu menghasilkan 20 apa pun lemak dan seratnya, karena energi dan protein adalah tujuan utama MBG.</li>
            <li>Lemak Kurang menurunkan skor satu tingkat; lemak Berlebih membatasi skor paling tinggi 50.</li>
            <li>Serat Kurang menurunkan skor satu tingkat lagi, sampai paling rendah 20.</li>
            <li>Sangat Layak (95) hanya mungkin jika kecukupan Tinggi, lemak Cukup, dan serat Cukup.</li>
          </ul>
          <p className="small">
            Tabel lengkap aturan dan konstantanya ada di{' '}
            <Link className="il" to={`/parameter/${active.id}`}>
              halaman parameter
            </Link>
            .
          </p>
        </section>

        <section className="panel vstack">
          <h2 className="h2">Rujukan</h2>
          <ul className="vstack-sm" style={{ paddingLeft: 20 }}>
            {(config.sources ?? []).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
            <li>Tabel Komposisi Pangan Indonesia (TKPI), Kementerian Kesehatan — data bahan pada aplikasi ini adalah subset awal yang perlu diverifikasi.</li>
          </ul>
        </section>

        <section className="panel vstack">
          <h2 className="h2">Batasan</h2>
          <ul className="vstack-sm" style={{ paddingLeft: 20 }}>
            <li>Alat bantu keputusan, bukan pengganti ahli gizi atau sertifikasi resmi menu.</li>
            <li>Tidak menilai harga, keamanan pangan (termasuk jeda waktu sajian), alergen, gula, natrium, vitamin, dan mineral.</li>
            <li>Lemak dari minyak goreng hanya terhitung jika minyak dimasukkan sebagai bahan.</li>
            <li>Titik himpunan dan aturan adalah nilai awal yang perlu dikalibrasi bersama pakar (lihat Uji pakar).</li>
            <li>Data (riwayat, parameter, menu uji) tersimpan di browser ini saja; tidak terlihat dari perangkat lain.</li>
          </ul>
          <Disclaimer />
        </section>

        <section className="panel vstack">
          <h2 className="h2">Data di browser ini</h2>
          <p className="small muted">
            Hapus semua riwayat, set parameter buatan sendiri, bahan kustom, menu mingguan, dan menu uji di browser ini, lalu
            kembali ke data awal.
          </p>
          <div>
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={() => {
                if (window.confirm('Hapus semua data di browser ini dan kembali ke data awal?')) {
                  resetAll()
                  toast('Data dikembalikan ke kondisi awal.')
                }
              }}
            >
              Reset semua data
            </button>
          </div>
        </section>
      </div>
    </Page>
  )
}
