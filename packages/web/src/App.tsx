// src/App.tsx
import { Routes, Route } from 'react-router-dom'
import Layout              from '@/components/layout/Layout'
import HomePage            from '@/pages/HomePage'
import ListingsPage        from '@/pages/ListingsPage'
import ListingDetailPage   from '@/pages/ListingDetailPage'
import SearchPage          from '@/pages/SearchPage'
import SubmitPage          from '@/pages/SubmitPage'
import AuthPage            from '@/pages/AuthPage'
import ClinicsPage         from '@/pages/ClinicsPage'
import MySubmissionsPage   from '@/pages/MySubmissionsPage'
import NotFoundPage        from '@/pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index                   element={<HomePage />} />
        <Route path="health-centers"   element={<ListingsPage category="health" />} />
        <Route path="pharmacies"       element={<ListingsPage category="pharmacy" />} />
        <Route path="listing/:id"      element={<ListingDetailPage />} />
        <Route path="search"           element={<SearchPage />} />
        <Route path="submit"           element={<SubmitPage />} />
        <Route path="auth"             element={<AuthPage />} />
        <Route path="clinics"          element={<ClinicsPage />} />
        <Route path="my-submissions"   element={<MySubmissionsPage />} />
        <Route path="*"                element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
