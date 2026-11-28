// src/pages/LoginPage.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import Logo from '@/components/common/Logo'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth, isAuth } = useAuthStore()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  if (isAuth) { navigate('/dashboard'); return null }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await authApi.login(email, password)
      if (res.user.role !== 'ADMIN') {
        setError('هذا الحساب لا يملك صلاحيات الأدمن')
        return
      }
      setAuth(res.user as any, res.accessToken)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.message ?? 'بيانات الدخول غير صحيحة')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4" dir="rtl">
      <div className="w-full max-w-sm">

        {/* الشعار */}
        <div className="text-center mb-8">
          <div className="flex justify-center"><Logo className="h-14" color="#2DD4BF" /></div>
          <p className="text-gray-500 font-ibm text-sm mt-1">لوحة إدارة النظام</p>
        </div>

        <div className="bg-gray-800 rounded-2xl p-7 border border-gray-700">
          <h1 className="font-cairo font-bold text-xl text-white mb-6 text-center">تسجيل الدخول</h1>

          {error && (
            <div className="bg-red-900/40 border border-red-700 text-red-300 rounded-xl px-4 py-3 text-sm font-ibm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-cairo text-gray-400 mb-1.5">البريد الإلكتروني</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@afyh.io"
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-white placeholder-gray-500 font-ibm text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-cairo text-gray-400 mb-1.5">كلمة المرور</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-white placeholder-gray-500 font-ibm text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-cairo font-semibold py-3 rounded-xl transition-colors mt-2"
            >
              {loading ? 'جاري الدخول...' : 'دخول'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
