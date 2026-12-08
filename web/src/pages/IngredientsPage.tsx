/** F-07: daftar bahan TKPI + bahan buatan pengguna. */
import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { addIngredient, deleteIngredient, useDB } from '../lib/store'
import { TKPI } from '../lib/seed'
import { fmt, NUTRIENT_META, toNumber } from '../lib/format'
import { checkNumber, type Errors } from '../lib/validate'
import { Page, confirmDelete, useToast } from '../components/ui'

export function IngredientsPage() {
  const db = useDB()
  const toast = useToast()
  const all = [...TKPI, ...db.customIngredients]
  const categories = [...new Set(all.map((i) => i.category))].sort()

  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [form, setForm] = useState<Record<string, string>>({ name: '', category: '', kalori: '', protein: '', lemak: '', serat: '' })
  const [errors, setErrors] = useState<Errors>({})

  const list = all
    .filter((i) => (!q || i.name.toLowerCase().includes(q.toLowerCase())) && (!category || i.category === category))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Errors = {}
    if (form.name.trim().length < 2) errs.name = 'Nama minimal 2 karakter.'
    if (form.category.trim().length < 2) errs.category = 'Kategori minimal 2 karakter.'
    for (const n of ['kalori', 'protein', 'lemak'] as const) {
      const msg = checkNumber(form[n], NUTRIENT_META.find((m) => m.key === n)!.label, 0, n === 'kalori' ? 1000 : 100)
      if (msg) errs[n] = msg
    }
    if (form.serat.trim()) {
      const msg = checkNumber(form.serat, 'Serat', 0, 100)
      if (msg) errs.serat = msg
    }
    setErrors(errs)
    if (Object.keys(errs).length) return

    addIngredient({
      name: form.name.trim().slice(0, 150),
      category: form.category.trim().slice(0, 60),
      kalori: toNumber(form.kalori),
      protein: toNumber(form.protein),
      lemak: toNumber(form.lemak),
      serat: form.serat.trim() ? toNumber(form.serat) : null,
    })
    toast(`Bahan "${form.name.trim()}" ditambahkan.`)
    setForm({ name: '', category: '', kalori: '', protein: '', lemak: '', serat: '' })
  }

  return (
    <Page
      title="Bahan pangan"
      description="Kandungan gizi per 100 gram berat dapat dimakan. Data TKPI di sini adalah subset awal dan perlu diverifikasi ke Tabel Komposisi Pangan Indonesia terbaru."
    >
      <div className="vstack-lg">
        <div className="panel row" style={{ padding: 16 }}>
          <input className="field__input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari bahan" style={{ flex: '1 1 200px' }} aria-label="Cari bahan" />
          <select aria-label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option value={c} key={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Bahan</th>
                <th>Kategori</th>
                <th className="num">Energi (kkal)</th>
                <th className="num">Protein (g)</th>
                <th className="num">Lemak (g)</th>
                <th className="num">Serat (g)</th>
                <th>Sumber</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td>{i.name}</td>
                  <td className="small muted">{i.category}</td>
                  <td className="num">{fmt(i.kalori, 1)}</td>
                  <td className="num">{fmt(i.protein, 1)}</td>
                  <td className="num">{fmt(i.lemak, 1)}</td>
                  <td className="num">{i.serat === null ? <span className="chip chip--warn">tidak ada data</span> : fmt(i.serat, 1)}</td>
                  <td>
                    <span className="chip">{i.source === 'tkpi' ? 'TKPI' : 'kustom'}</span>
                  </td>
                  <td className="right">
                    {i.source === 'kustom' && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        aria-label={`Hapus ${i.name}`}
                        onClick={() => confirmDelete('bahan ini') && (deleteIngredient(i.id), toast('Bahan dihapus.'))}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td colSpan={8} className="muted">
                    Tidak ada bahan yang cocok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <section className="panel vstack">
          <div>
            <h2 className="h2">Tambah bahan sendiri</h2>
            <p className="small muted">Untuk bahan yang belum ada. Isi nilai per 100 gram; serat boleh kosong bila tidak diketahui.</p>
          </div>
          <form className="vstack" onSubmit={submit} noValidate>
            <div className="grid-2">
              {[
                { key: 'name', label: 'Nama bahan', placeholder: 'Misal: Pepes ikan' },
                { key: 'category', label: 'Kategori', placeholder: 'Misal: Lauk hewani' },
              ].map((f) => (
                <div className="field" key={f.key}>
                  <label className="field__label" htmlFor={`new-${f.key}`}>
                    {f.label}
                  </label>
                  <input
                    className="field__input"
                    id={`new-${f.key}`}
                    value={form[f.key]}
                    placeholder={f.placeholder}
                    list={f.key === 'category' ? 'category-list' : undefined}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                  {errors[f.key] && <span className="field__error">{errors[f.key]}</span>}
                </div>
              ))}
            </div>
            <datalist id="category-list">
              {categories.map((c) => (
                <option value={c} key={c} />
              ))}
            </datalist>
            <div className="grid-4">
              {NUTRIENT_META.map((n) => (
                <div className="field" key={n.key}>
                  <label className="field__label" htmlFor={`new-${n.key}`}>
                    {n.label} per 100 g ({n.unit})
                  </label>
                  <input
                    className="field__input num"
                    id={`new-${n.key}`}
                    inputMode="decimal"
                    value={form[n.key]}
                    placeholder={n.key === 'serat' ? 'kosongkan bila tidak ada' : '0'}
                    onChange={(e) => setForm({ ...form, [n.key]: e.target.value })}
                  />
                  {errors[n.key] && <span className="field__error">{errors[n.key]}</span>}
                </div>
              ))}
            </div>
            <div>
              <button className="btn btn--primary btn--sm" type="submit">
                Simpan bahan
              </button>
            </div>
          </form>
        </section>
      </div>
    </Page>
  )
}
