// src/App.tsx
import { Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout         from '@/components/layout/AdminLayout'
import LoginPage           from '@/pages/LoginPage'
import DashboardPage       from '@/pages/DashboardPage'
import PendingPage         from '@/pages/PendingPage'
import ListingsAdminPage   from '@/pages/ListingsAdminPage'
import ClinicsAdminPage    from '@/pages/ClinicsAdminPage'
import DoctorsAdminPage    from '@/pages/DoctorsAdminPage'
import PromotionsAdminPage from '@/pages/PromotionsAdminPage'
import UsersAdminPage      from '@/pages/UsersAdminPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"  element={<DashboardPage />} />
        <Route path="pending"    element={<PendingPage />} />
        <Route path="listings"   element={<ListingsAdminPage />} />
        <Route path="clinics"    element={<ClinicsAdminPage />} />
        <Route path="doctors"    element={<DoctorsAdminPage />} />
        <Route path="promotions" element={<PromotionsAdminPage />} />
        <Route path="users"      element={<UsersAdminPage />} />
        <Route path="*"          element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
