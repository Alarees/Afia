// src/components/layout/Sidebar.tsx
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth.store'
import Logo from '@/components/common/Logo'

const NAV = [
  { to: '/dashboard',    icon: '📊', label: 'الإحصائيات' },
  { to: '/pending',      icon: '⏳', label: 'الطلبات المعلّقة', badge: true },
  { to: '/listings',     icon: '🏥', label: 'المراكز والصيدليات' },
  { to: '/clinics',      icon: '🩺', label: 'العيادات' },
  { to: '/doctors',      icon: '👨‍⚕️', label: 'الأطباء' },
  { to: '/promotions',   icon: '📢', label: 'العروض والإعلانات' },
  { to: '/users',        icon: '👥', label: 'المستخدمون' },
]

interface Props { pendingCount?: number }

export default function Sidebar({ pendingCount }: Props) {
  const { logout, user } = useAuthStore()
  const navigate = useNavigate()

  return (
    <aside className="w-56 shrink-0 bg-gray-900 min-h-screen flex flex-col">

      {/* الشعار */}
      <div className="px-5 py-5 border-b border-gray-800">
        <Logo className="h-8" color="#2DD4BF" />
        <p className="text-xs text-gray-500 font-ibm mt-0.5">لوحة الإدارة</p>
      </div>

      {/* التنقل */}
      <nav className="flex-1 py-4 space-y-0.5 px-2">
        {NAV.map(({ to, icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-cairo transition-colors ${
                isActive
                  ? 'bg-teal-600 text-white font-semibold'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <span className="text-base leading-none">{icon}</span>
            <span className="flex-1">{label}</span>
            {badge && pendingCount ? (
              <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                {pendingCount}
              </span>
            ) : null}
          </NavLink>
        ))}
      </nav>

      {/* المستخدم */}
      <div className="px-4 py-4 border-t border-gray-800">
        <p className="text-xs text-gray-500 font-ibm mb-0.5">مسجّل كـ</p>
        <p className="text-sm text-gray-300 font-cairo font-semibold truncate">{user?.name}</p>
        <button
          onClick={() => { logout(); navigate('/login') }}
          className="mt-3 w-full text-center text-xs text-red-400 hover:text-red-300 font-cairo py-1.5 rounded-lg hover:bg-gray-800 transition-colors"
        >
          تسجيل الخروج
        </button>
      </div>
    </aside>
  )
}
