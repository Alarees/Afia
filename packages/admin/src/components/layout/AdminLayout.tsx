// src/components/layout/AdminLayout.tsx
import { Outlet, Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth.store'
import { dashboardApi } from '@/lib/api'
import Sidebar from './Sidebar'

export default function AdminLayout() {
  const { isAuth } = useAuthStore()

  const { data: dashboard } = useQuery({
    queryKey: ['dashboard'],
    queryFn:  dashboardApi.get,
    enabled:  isAuth,
    refetchInterval: 60_000,
  })

  if (!isAuth) return <Navigate to="/login" replace />

  return (
    <div className="flex min-h-screen bg-gray-100" dir="rtl">
      <Sidebar pendingCount={dashboard?.stats.pendingListings} />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
