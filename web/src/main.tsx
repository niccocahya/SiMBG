import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
// Tampilan yang sama dengan versi AdonisJS (app.css → theme.css)
import '../../resources/css/main.css'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/ui'
import { EvaluatePage } from './pages/EvaluatePage'
import { ResultPage } from './pages/ResultPage'
import { ComparePage, HistoryPage } from './pages/HistoryPage'
import { WeeklyIndexPage, WeeklyShowPage } from './pages/WeeklyPages'
import { IngredientsPage } from './pages/IngredientsPage'
import { ParameterEditPage, ParametersIndexPage } from './pages/ParameterPages'
import { ExpertPage } from './pages/ExpertPage'
import { AboutPage } from './pages/AboutPage'
import { NotFoundPage } from './pages/NotFoundPage'

/** Gulir ke atas setiap pindah halaman. */
function ScrollToTop() {
  const { pathname } = useLocation()
  // Kurung kurawal wajib: di Chrome baru scrollTo() mengembalikan Promise,
  // dan React menolak effect yang mengembalikan selain fungsi.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Form evaluasi dibuat ulang saat ?dari= berubah ("Ubah input" dari halaman hasil). */
function EvaluateRoute() {
  const { search } = useLocation()
  return <EvaluatePage key={search} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <ScrollToTop />
        <Routes>
          {/* Halaman dengan sidebar */}
          <Route element={<Layout />}>
            <Route path="/" element={<EvaluateRoute />} />
            <Route path="/mingguan" element={<WeeklyIndexPage />} />
            <Route path="/mingguan/:uuid" element={<WeeklyShowPage />} />
            <Route path="/bahan" element={<IngredientsPage />} />
            <Route path="/tentang" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          {/* Halaman lebar tanpa sidebar */}
          <Route element={<Layout sidebar={false} />}>
            <Route path="/evaluasi/:uuid" element={<ResultPage />} />
            <Route path="/riwayat" element={<HistoryPage />} />
            <Route path="/bandingkan" element={<ComparePage />} />
            <Route path="/parameter" element={<ParametersIndexPage />} />
            <Route path="/parameter/:id" element={<ParameterEditPage />} />
            <Route path="/uji-pakar" element={<ExpertPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
)
