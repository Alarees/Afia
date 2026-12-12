import { useDocumentMeta } from '../lib/useDocumentMeta'
// src/pages/AuthPage.tsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { isValidEmail, isValidSudanesePhone, isValidPassword, VALIDATION_MESSAGES } from '@/shared/index'
import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import Logo from '@/components/common/Logo'

type Tab = 'login' | 'register'

export default function AuthPage() {
  useDocumentMeta('تسجيل الدخول — عافية')
  const navigate  = useNavigate()
  const { setAuth } = useAuthStore()
  const [tab, setTab] = useState<Tab>('login')

  // حقول تسجيل الدخول
  const [loginEmail,    setLoginEmail]    = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // حقول إنشاء الحساب
  const [regName,     setRegName]     = useState('')
  const [regEmail,    setRegEmail]    = useState('')
  const [regPhone,    setRegPhone]    = useState('')
  const [regPassword, setRegPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  // ── تسجيل الدخول ──────────────────────────────────────
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!isValidEmail(loginEmail)) { setError(VALIDATION_MESSAGES.email); return }
    setLoading(true)
    try {
      const res = await authApi.login({ email: loginEmail, password: loginPassword })
      setAuth(res.user, res.accessToken, res.refreshToken)
      navigate('/')
    } catch (err: any) {
      setError(err.message ?? 'بيانات الدخول غير صحيحة')
    } finally {
      setLoading(false)
    }
  }

  // ── إنشاء حساب ────────────────────────────────────────
  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!regName.trim())                    { setError(VALIDATION_MESSAGES.required); return }
    if (!isValidEmail(regEmail))            { setError(VALIDATION_MESSAGES.email);    return }
    if (!isValidSudanesePhone(regPhone))    { setError(VALIDATION_MESSAGES.phone);    return }
    if (!isValidPassword(regPassword))      { setError(VALIDATION_MESSAGES.password); return }
    setLoading(true)
    try {
      const res = await authApi.register({
        name: regName, email: regEmail,
        phone: regPhone, password: regPassword,
      })
      setAuth(res.user, res.accessToken, res.refreshToken)
      navigate('/')
    } catch (err: any) {
      setError(err.message ?? 'حدث خطأ، يرجى المحاولة مجدداً')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">

        {/* الشعار */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-block">
            <Logo className="h-14" color="#0B7B6B" />
          </Link>
          <p className="text-gray-400 font-ibm text-sm mt-2">
            {tab === 'login' ? 'أهلاً بعودتك' : 'انضم إلى دليل عافية'}
          </p>
        </div>

        <div className="card p-6 sm:p-8">

          {/* تبويبات */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            <button
              onClick={() => { setTab('login'); setError('') }}
              className={`flex-1 py-2 rounded-lg font-cairo text-sm font-semibold transition-all ${
                tab === 'login'
                  ? 'bg-white text-teal-700 shadow'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              onClick={() => { setTab('register'); setError('') }}
              className={`flex-1 py-2 rounded-lg font-cairo text-sm font-semibold transition-all ${
                tab === 'register'
                  ? 'bg-white text-teal-700 shadow'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              إنشاء حساب
            </button>
          </div>

          {/* رسالة الخطأ */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-ibm mb-4">
              {error}
            </div>
          )}

          {/* ── نموذج تسجيل الدخول ── */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block font-cairo font-semibold text-gray-700 text-sm mb-1.5">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="input"
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="block font-cairo font-semibold text-gray-700 text-sm mb-1.5">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input"
                  required
                  autoComplete="current-password"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-2"
              >
                {loading ? 'جاري الدخول...' : 'دخول'}
              </button>
            </form>
          )}

          {/* ── نموذج إنشاء الحساب ── */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block font-cairo font-semibold text-gray-700 text-sm mb-1.5">
                  الاسم الكامل <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="محمد أحمد"
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block font-cairo font-semibold text-gray-700 text-sm mb-1.5">
                  البريد الإلكتروني <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="input"
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <label className="block font-cairo font-semibold text-gray-700 text-sm mb-1.5">
                  رقم الهاتف <span className="text-red-400">*</span>
                </label>
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="09 أو 01 + 8 أرقام"
                  className="input"
                  required
                  dir="ltr"
                />
                <p className="text-xs text-gray-400 font-ibm mt-1">
                  يجب أن يبدأ بـ 09 أو 01 ويتكون من 10 أرقام
                </p>
              </div>
              <div>
                <label className="block font-cairo font-semibold text-gray-700 text-sm mb-1.5">
                  كلمة المرور <span className="text-red-400">*</span>
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input"
                  required
                  autoComplete="new-password"
                />
                <p className="text-xs text-gray-400 font-ibm mt-1">8 أحرف على الأقل</p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-2"
              >
                {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
              </button>
              <p className="text-xs text-center text-gray-400 font-ibm">
                بإنشاء حساب توافق على شروط الاستخدام وسياسة الخصوصية
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
