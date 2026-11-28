// src/components/layout/Navbar.tsx
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/auth.store'

export default function Navbar() {
  const { isAuth, isAdmin, user, logout } = useAuthStore()
  const navigate  = useNavigate()
  const location  = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-teal-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">

          {/* الشعار */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="font-cairo font-extrabold text-2xl text-teal-600 tracking-tight">
              عافية
            </span>
            <span className="hidden sm:inline text-xs text-teal-400 font-ibm mt-1">
              afyh.io
            </span>
          </Link>

          {/* روابط التنقل */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/health-centers"
              className={`px-4 py-2 rounded-lg font-cairo text-sm transition-colors ${
                isActive('/health-centers')
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-teal-600'
              }`}
            >
              🏥 المراكز الصحية
            </Link>
            <Link
              to="/pharmacies"
              className={`px-4 py-2 rounded-lg font-cairo text-sm transition-colors ${
                isActive('/pharmacies')
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-teal-600'
              }`}
            >
              💊 الصيدليات
            </Link>
            <Link
              to="/clinics"
              className={`px-4 py-2 rounded-lg font-cairo text-sm transition-colors ${
                isActive('/clinics')
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-teal-600'
              }`}
            >
              🩺 العيادات
            </Link>
            <Link
              to="/search"
              className={`px-4 py-2 rounded-lg font-cairo text-sm transition-colors ${
                isActive('/search')
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-teal-600'
              }`}
            >
              🔍 بحث متقدم
            </Link>
          </nav>

          {/* يمين النافبار */}
          <div className="flex items-center gap-2">
            {isAuth ? (
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link to="/admin" className="btn-outline text-sm py-1.5 px-3">
                    ⚙️ الإدارة
                  </Link>
                )}
                <div className="relative group">
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                    <span className="font-cairo text-sm text-gray-700">{user?.name}</span>
                    <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-cairo font-bold text-sm">
                      {user?.name?.[0]}
                    </div>
                  </button>
                  {/* قائمة منسدلة */}
                  <div className="absolute left-0 top-full mt-1 w-44 bg-white border border-gray-100 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
                    <Link to="/my-submissions" className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-700 rounded-t-xl font-cairo">
                      طلباتي
                    </Link>
                    <button
                      onClick={() => { logout(); navigate('/') }}
                      className="w-full text-right px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-b-xl font-cairo"
                    >
                      تسجيل الخروج
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/auth" className="btn-ghost text-sm py-1.5">
                  دخول
                </Link>
                <Link to="/submit" className="btn-primary text-sm py-1.5 px-4">
                  + أضف مكانك
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* شريط التنقل للموبايل */}
      <nav className="md:hidden flex border-t border-gray-100">
        <Link to="/health-centers" className="flex-1 text-center py-2 text-xs text-gray-600 hover:text-teal-600 hover:bg-teal-50 transition-colors font-cairo">
          🏥 مراكز
        </Link>
        <Link to="/pharmacies" className="flex-1 text-center py-2 text-xs text-gray-600 hover:text-teal-600 hover:bg-teal-50 transition-colors font-cairo">
          💊 صيدليات
        </Link>
        <Link to="/clinics" className="flex-1 text-center py-2 text-xs text-gray-600 hover:text-teal-600 hover:bg-teal-50 transition-colors font-cairo">
          🩺 عيادات
        </Link>
        <Link to="/search" className="flex-1 text-center py-2 text-xs text-gray-600 hover:text-teal-600 hover:bg-teal-50 transition-colors font-cairo">
          🔍 بحث
        </Link>
        <Link to="/submit" className="flex-1 text-center py-2 text-xs text-teal-600 font-semibold hover:bg-teal-50 transition-colors font-cairo">
          + إضافة
        </Link>
      </nav>
    </header>
  )
}
