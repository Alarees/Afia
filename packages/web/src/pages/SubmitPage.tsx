import { useDocumentMeta } from '../lib/useDocumentMeta'
// src/pages/SubmitPage.tsx
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ListingCategory, CATEGORY_OPTIONS, WEEK_DAYS, SPECIALTY_OPTIONS, MedicalSpecialty } from '@/shared/index'
import { listingsApi, searchApi, publicDoctorsApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'

export default function SubmitPage() {
  useDocumentMeta('إضافة مكان — عافية')
  const { isAuth } = useAuthStore()
  const navigate   = useNavigate()
  const mapRef     = useRef<HTMLDivElement>(null)
  const leafletMap = useRef<any>(null)
  const markerRef  = useRef<any>(null)

  const [form, setForm] = useState({
    name: '', phone: '', category: ListingCategory.HEALTH_CENTER as ListingCategory,
    stateId: '', cityId: '', address: '', lat: 0, lng: 0,
    scheduleDays: [] as string[], scheduleFrom: '08:00', scheduleTo: '22:00',
  })
  const [logo,    setLogo]    = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error,   setError]   = useState('')

  const { data: states } = useQuery({ queryKey: ['states'], queryFn: searchApi.getStates })
  const { data: cities } = useQuery({
    queryKey: ['cities', form.stateId],
    queryFn:  () => searchApi.getCities(form.stateId),
    enabled:  !!form.stateId,
  })

  // تهيئة الخريطة
  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return
    import('leaflet').then((L) => {
      const map = L.map(mapRef.current!, { center: [15.5519, 32.5324], zoom: 12 })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng
        if (markerRef.current) markerRef.current.setLatLng([lat, lng])
        else markerRef.current = L.marker([lat, lng]).addTo(map)
        setForm(f => ({ ...f, lat, lng }))
      })
      leafletMap.current = map
    })
    return () => { leafletMap.current?.remove(); leafletMap.current = null }
  }, [])

  function toggleDay(day: string) {
    setForm(f => ({
      ...f,
      scheduleDays: f.scheduleDays.includes(day)
        ? f.scheduleDays.filter(d => d !== day)
        : [...f.scheduleDays, day],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name || !form.category || !form.stateId) { setError('يرجى ملء الحقول الإلزامية'); return }
    if (!form.cityId) { setError('المدينة / المحلية مطلوبة'); return }
    if (!form.lat || !form.lng) { setError('يرجى تحديد الموقع على الخريطة'); return }
    if (!/^(09|01)\d{8}$/.test(form.phone)) { setError('رقم الهاتف غير صالح، يجب أن يبدأ بـ 09 أو 01 ويتكون من 10 أرقام'); return }

    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('name',     form.name)
      fd.append('phone',    form.phone)
      fd.append('category', form.category)
      fd.append('address',  form.address)
      fd.append('stateId',  form.stateId)
      fd.append('cityId',   form.cityId)
      fd.append('lat',      String(form.lat))
      fd.append('lng',      String(form.lng))
      if (form.scheduleDays.length > 0) {
        fd.append('schedule', JSON.stringify({
          days: form.scheduleDays,
          timeFrom: form.scheduleFrom,
          timeTo:   form.scheduleTo,
        }))
      }
      if (logo) fd.append('logo', logo)
      await listingsApi.create(fd)
      setSuccess(true)
    } catch (err: any) {
      setError(err.message ?? 'حدث خطأ، يرجى المحاولة مجدداً')
    } finally {
      setLoading(false)
    }
  }

  if (!isAuth) return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <p className="text-5xl mb-4">🔐</p>
      <h2 className="font-cairo font-bold text-xl text-gray-700 mb-2">تسجيل الدخول مطلوب</h2>
      <p className="text-gray-400 font-ibm mb-6">يجب تسجيل الدخول لإضافة مكان جديد</p>
      <Link to="/auth" className="btn-primary">تسجيل الدخول</Link>
    </div>
  )

  if (success) return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <p className="text-5xl mb-4">✅</p>
      <h2 className="font-cairo font-bold text-xl text-gray-700 mb-2">تم إرسال طلبك بنجاح!</h2>
      <p className="text-gray-400 font-ibm mb-6">سيتم مراجعة بياناتك من قِبل الفريق قبل النشر</p>
      <div className="flex gap-3 justify-center">
        <Link to="/" className="btn-primary">الرئيسية</Link>
        <Link to="/my-submissions" className="btn-outline">طلباتي</Link>
      </div>
    </div>
  )

  const field = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [key]: e.target.value }))

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-cairo font-bold text-2xl text-gray-800 mb-2">إضافة مكان جديد</h1>
      <p className="text-gray-400 font-ibm text-sm mb-8">سيتم مراجعة المعلومات قبل نشرها في الدليل</p>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* نوع المكان */}
        <div>
          <label className="block font-cairo font-semibold text-gray-700 mb-2">
            نوع المكان <span className="text-red-400">*</span>
          </label>
          <div className="flex gap-3 flex-wrap">
            {CATEGORY_OPTIONS.map((cat) => (
              <button key={cat.value} type="button"
                onClick={() => setForm(f => ({ ...f, category: cat.value }))}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 font-cairo text-sm transition-all ${
                  form.category === cat.value
                    ? 'border-teal-500 bg-teal-50 text-teal-700 font-semibold'
                    : 'border-gray-200 text-gray-500 hover:border-teal-200'
                }`}>
                {cat.icon} {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* الاسم */}
        <div>
          <label className="block font-cairo font-semibold text-gray-700 mb-2">
            اسم المكان <span className="text-red-400">*</span>
          </label>
          <input value={form.name} onChange={field('name')} className="input"
            placeholder="مثال: مستشفى الخرطوم التخصصي" required />
        </div>

        {/* الهاتف */}
        <div>
          <label className="block font-cairo font-semibold text-gray-700 mb-2">
            رقم الهاتف <span className="text-gray-400 font-normal text-xs">(اختياري)</span>
          </label>
          <input value={form.phone} onChange={field('phone')} className="input" placeholder="09xxxxxxxx" />
        </div>

        {/* الولاية والمدينة */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-cairo font-semibold text-gray-700 mb-2">
              الولاية <span className="text-red-400">*</span>
            </label>
            <select value={form.stateId} onChange={field('stateId')} className="input" required>
              <option value="">اختر الولاية</option>
              {states?.map(s => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-cairo font-semibold text-gray-700 mb-2">
              المدينة / المحلية <span className="text-red-400">*</span>
            </label>
            <select value={form.cityId} onChange={field('cityId')} className="input"
              disabled={!form.stateId} required>
              <option value="">اختر المدينة</option>
              {cities?.map(c => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
            </select>
          </div>
        </div>

        {/* العنوان */}
        <div>
          <label className="block font-cairo font-semibold text-gray-700 mb-2">العنوان التفصيلي</label>
          <input value={form.address} onChange={field('address')} className="input"
            placeholder="مثال: شارع المطار — بري" />
        </div>

        {/* مواعيد العمل */}
        <div className="card p-5">
          <label className="block font-cairo font-semibold text-gray-700 mb-3">
            مواعيد العمل <span className="text-gray-400 font-normal text-xs">(اختياري)</span>
          </label>
          <div className="flex flex-wrap gap-2 mb-4">
            {WEEK_DAYS.map(day => (
              <button key={day} type="button" onClick={() => toggleDay(day)}
                className={`px-3 py-1.5 rounded-xl text-sm font-cairo border transition-colors ${
                  form.scheduleDays.includes(day)
                    ? 'bg-teal-500 border-teal-500 text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-teal-300'
                }`}>
                {day}
              </button>
            ))}
          </div>
          {form.scheduleDays.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-cairo text-gray-600 mb-1">من</label>
                <input type="time" value={form.scheduleFrom}
                  onChange={e => setForm(f => ({ ...f, scheduleFrom: e.target.value }))}
                  className="input" dir="ltr" />
              </div>
              <div>
                <label className="block text-sm font-cairo text-gray-600 mb-1">إلى</label>
                <input type="time" value={form.scheduleTo}
                  onChange={e => setForm(f => ({ ...f, scheduleTo: e.target.value }))}
                  className="input" dir="ltr" />
              </div>
            </div>
          )}
        </div>

        {/* الخريطة */}
        <div>
          <label className="block font-cairo font-semibold text-gray-700 mb-2">
            الموقع على الخريطة <span className="text-red-400">*</span>
            <span className="text-gray-400 font-normal text-xs me-2">(انقر لتحديد الموقع)</span>
          </label>
          <div ref={mapRef} className="rounded-2xl border border-teal-100 overflow-hidden" style={{ height: '280px' }} />
          {form.lat !== 0 && (
            <p className="text-xs text-teal-600 font-ibm mt-1.5">
              ✓ تم تحديد الموقع: {form.lat.toFixed(5)}, {form.lng.toFixed(5)}
            </p>
          )}
        </div>

        {/* الشعار */}
        <div>
          <label className="block font-cairo font-semibold text-gray-700 mb-2">
            شعار المكان <span className="text-gray-400 font-normal text-xs">(اختياري)</span>
          </label>
          <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center hover:border-teal-300 transition-colors">
            <input type="file" accept="image/*"
              onChange={(e) => setLogo(e.target.files?.[0] ?? null)}
              className="hidden" id="logo-upload" />
            <label htmlFor="logo-upload" className="cursor-pointer">
              {logo ? (
                <div>
                  <p className="text-teal-600 font-cairo font-semibold">{logo.name}</p>
                  <p className="text-xs text-gray-400 mt-1 font-ibm">انقر لتغيير الصورة</p>
                </div>
              ) : (
                <div>
                  <p className="text-3xl mb-2">🖼️</p>
                  <p className="font-cairo text-gray-500 text-sm">اسحب الصورة هنا أو اضغط للرفع</p>
                  <p className="text-xs text-gray-400 mt-1 font-ibm">PNG, JPG — حد أقصى 2MB</p>
                </div>
              )}
            </label>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-ibm">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? 'جاري الإرسال...' : 'إرسال الطلب'}
          </button>
          <Link to="/" className="btn-outline px-6">إلغاء</Link>
        </div>
        <p className="text-center text-xs text-gray-400 font-ibm">
          سيتم مراجعة طلبك من قِبل الفريق خلال 24 ساعة
        </p>
      </form>
    </div>
  )
}
