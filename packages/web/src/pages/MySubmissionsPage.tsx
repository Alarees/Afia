import { useDocumentMeta } from '../lib/useDocumentMeta'
import { listingPath } from '../lib/listingPath'
// src/pages/MySubmissionsPage.tsx
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { WEEK_DAYS, SPECIALTY_OPTIONS, MedicalSpecialty, getCategoryIcon, getCategoryLabel, getSpecialtyLabel } from '@/shared/index'
import { listingsApi, myListingsApi, freePromotionsApi, publicDoctorsApi, searchApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import Modal from '@/components/common/Modal'

const STATUS_STYLE = {
  PENDING:  { label: 'قيد المراجعة', cls: 'badge-orange', icon: '⏳' },
  APPROVED: { label: 'مقبول ومنشور', cls: 'badge-green',  icon: '✅' },
  REJECTED: { label: 'مرفوض',        cls: 'badge-red',    icon: '❌' },
} as const

export default function MySubmissionsPage() {
  useDocumentMeta('إضافاتي — عافية')
  const { isAuth } = useAuthStore()
  const navigate   = useNavigate()
  const qc         = useQueryClient()

  // ── حالة التحرير ──────────────────────────────────────
  const [editId,   setEditId]   = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // ── حالة العرض المجاني ────────────────────────────────
  const [promoListingId, setPromoListingId] = useState<string | null>(null)
  const [promoForm, setPromoForm] = useState({ title: '', description: '', endDate: '' })

  // ── حالة إضافة عيادة ──────────────────────────────────
  const [clinicListingId, setClinicListingId] = useState<string | null>(null)
  const [clinicForm, setClinicForm] = useState({
    name: '', specialty: MedicalSpecialty.GENERAL as MedicalSpecialty,
    scheduleDays: [] as string[], scheduleFrom: '08:00', scheduleTo: '14:00',
  })
  const [doctorSearch,   setDoctorSearch]   = useState('')
  const [doctorResults,  setDoctorResults]  = useState<any[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<{ id: string; name: string } | null>(null)
  const [newDoctorMode,  setNewDoctorMode]  = useState(false)
  const [newDoctorForm,  setNewDoctorForm]  = useState({ name: '', specialty: MedicalSpecialty.GENERAL as MedicalSpecialty, phone: '' })

  const { data: listings, isLoading } = useQuery({
    queryKey: ['my-submissions'],
    queryFn:  listingsApi.getMySubmissions,
    enabled:  isAuth,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => myListingsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-submissions'] }); setDeleteId(null) },
  })

  const promoMut = useMutation({
    mutationFn: () => freePromotionsApi.create({ listingId: promoListingId!, ...promoForm }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-submissions'] })
      setPromoListingId(null)
      setPromoForm({ title: '', description: '', endDate: '' })
    },
  })

  // البحث عن طبيب
  useEffect(() => {
    if (doctorSearch.length < 2) { setDoctorResults([]); return }
    const timer = setTimeout(async () => {
      const res = await publicDoctorsApi.search(doctorSearch)
      setDoctorResults(res ?? [])
    }, 400)
    return () => clearTimeout(timer)
  }, [doctorSearch])

  function toggleClinicDay(day: string) {
    setClinicForm(f => ({
      ...f,
      scheduleDays: f.scheduleDays.includes(day)
        ? f.scheduleDays.filter(d => d !== day)
        : [...f.scheduleDays, day],
    }))
  }

  async function handleAddClinic() {
    if (!clinicListingId || !clinicForm.name) return
    try {
      // إضافة عيادة أولاً — يتطلب موافقة الأدمن فعلياً
      // هنا نرسل الطلب للأدمن عبر POST /clinics
      const { clinic } = await fetch('/api/v1/clinics', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
        },
        body: JSON.stringify({
          listingId: clinicListingId,
          name:      clinicForm.name,
          specialty: clinicForm.specialty,
        }),
      }).then(r => r.json())

      // ربط الطبيب بالعيادة
      if (selectedDoctor) {
        await publicDoctorsApi.addToClinic(clinic.id, selectedDoctor.id, {
          days:     clinicForm.scheduleDays,
          timeFrom: clinicForm.scheduleFrom,
          timeTo:   clinicForm.scheduleTo,
        })
      } else if (newDoctorMode && newDoctorForm.name) {
        const { doctor } = await publicDoctorsApi.create(newDoctorForm)
        await publicDoctorsApi.addToClinic(clinic.id, doctor.id, {
          days:     clinicForm.scheduleDays,
          timeFrom: clinicForm.scheduleFrom,
          timeTo:   clinicForm.scheduleTo,
        })
      }

      qc.invalidateQueries({ queryKey: ['my-submissions'] })
      setClinicListingId(null)
      setClinicForm({ name: '', specialty: MedicalSpecialty.GENERAL, scheduleDays: [], scheduleFrom: '08:00', scheduleTo: '14:00' })
      setSelectedDoctor(null); setDoctorSearch(''); setNewDoctorMode(false)
    } catch (err: any) {
      alert(err.message ?? 'حدث خطأ')
    }
  }

  if (!isAuth) return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <p className="text-5xl mb-4">🔐</p>
      <h2 className="font-cairo font-bold text-xl text-gray-700 mb-2">تسجيل الدخول مطلوب</h2>
      <Link to="/auth" className="btn-primary">تسجيل الدخول</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-cairo font-bold text-2xl text-gray-800">طلباتي</h1>
          <p className="text-gray-400 text-sm font-ibm mt-1">الأماكن التي أضفتها إلى دليل عافية</p>
        </div>
        <Link to="/submit" className="btn-primary">+ إضافة مكان</Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
        </div>
      ) : !listings || listings.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-5xl mb-4">📋</p>
          <p className="font-cairo font-semibold text-gray-600 text-lg mb-2">لم تضف أي مكان بعد</p>
          <Link to="/submit" className="btn-primary inline-block mt-2">+ أضف مكانك الآن</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => {
            const status = STATUS_STYLE[listing.status as keyof typeof STATUS_STYLE]
            return (
              <div key={listing.id} className="card p-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-2xl shrink-0">
                    {listing.logoUrl
                      ? <img src={listing.logoUrl} className="w-10 h-10 object-contain rounded-lg" alt="" />
                      : getCategoryIcon(listing.category)
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="font-cairo font-bold text-gray-800">{listing.name}</h3>
                        <p className="text-xs text-gray-400 font-ibm mt-0.5">
                          {getCategoryLabel(listing.category)}
                          {listing.state && ` — ${listing.state.nameAr}`}
                        </p>
                      </div>
                      <span className={`badge text-xs ${status.cls}`}>{status.icon} {status.label}</span>
                    </div>

                    {listing.status === 'REJECTED' && listing.reviewNote && (
                      <div className="mt-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                        <p className="text-xs text-red-600 font-ibm">
                          <span className="font-semibold">سبب الرفض:</span> {listing.reviewNote}
                        </p>
                      </div>
                    )}

                    {/* أزرار الإجراءات */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {listing.status === 'APPROVED' && (
                        <Link to={listingPath(listing)}
                          className="text-xs text-teal-600 hover:text-teal-700 font-cairo font-semibold px-3 py-1.5 bg-teal-50 rounded-lg border border-teal-200">
                          عرض الصفحة ←
                        </Link>
                      )}
                      <button onClick={() => setEditId(listing.id)}
                        className="text-xs text-blue-600 font-cairo px-3 py-1.5 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors">
                        ✏️ تعديل
                      </button>
                      {listing.status === 'APPROVED' && listing.category !== 'PHARMACY' && (
                        <button onClick={() => setClinicListingId(listing.id)}
                          className="text-xs text-purple-600 font-cairo px-3 py-1.5 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition-colors">
                          🩺 إضافة عيادة
                        </button>
                      )}
                      {listing.status === 'APPROVED' && (
                        <button onClick={() => setPromoListingId(listing.id)}
                          className="text-xs text-orange-600 font-cairo px-3 py-1.5 bg-orange-50 rounded-lg border border-orange-200 hover:bg-orange-100 transition-colors">
                          📢 إضافة عرض
                        </button>
                      )}
                      <button onClick={() => setDeleteId(listing.id)}
                        className="text-xs text-red-500 font-cairo px-3 py-1.5 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition-colors">
                        🗑️ حذف
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── نافذة التعديل ── */}
      <EditModal
        id={editId}
        listing={listings?.find(l => l.id === editId)}
        onClose={() => setEditId(null)}
        onSuccess={() => { qc.invalidateQueries({ queryKey: ['my-submissions'] }); setEditId(null) }}
        states={[]}
      />

      {/* ── نافذة تأكيد الحذف ── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <p className="font-cairo text-gray-800 text-center mb-5">
              هل أنت متأكد من حذف هذا المكان؟<br/>
              <span className="text-sm text-gray-400 font-ibm">لا يمكن التراجع عن هذا الإجراء</span>
            </p>
            <div className="flex gap-3">
              <button onClick={() => deleteMut.mutate(deleteId)} disabled={deleteMut.isPending}
                className="flex-1 py-2 rounded-xl font-cairo font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50">
                {deleteMut.isPending ? '...' : 'حذف'}
              </button>
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2 rounded-xl font-cairo border border-gray-200 text-gray-600 hover:bg-gray-50">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── نافذة إضافة عرض مجاني ── */}
      {promoListingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPromoListingId(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl p-6 max-w-md w-full">
            <h2 className="font-cairo font-bold text-lg text-gray-800 mb-5">📢 إضافة عرض مجاني</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
                  عنوان العرض <span className="text-red-400">*</span>
                </label>
                <input value={promoForm.title}
                  onChange={e => setPromoForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="مثال: خصم 10% على الكشف"
                  className="input" />
              </div>
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">الوصف</label>
                <textarea value={promoForm.description}
                  onChange={e => setPromoForm(f => ({ ...f, description: e.target.value }))}
                  rows={2} placeholder="تفاصيل العرض..." className="input resize-none" />
              </div>
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">تاريخ الانتهاء</label>
                <input type="date" value={promoForm.endDate}
                  onChange={e => setPromoForm(f => ({ ...f, endDate: e.target.value }))}
                  className="input" dir="ltr" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => promoMut.mutate()}
                  disabled={!promoForm.title || promoMut.isPending}
                  className="flex-1 btn-primary disabled:opacity-50">
                  {promoMut.isPending ? 'جاري...' : 'إضافة العرض'}
                </button>
                <button onClick={() => setPromoListingId(null)} className="flex-1 btn-outline">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── نافذة إضافة عيادة ── */}
      {clinicListingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/50" onClick={() => setClinicListingId(null)} />
          <div className="relative bg-white rounded-2xl shadow-xl p-6 max-w-lg w-full my-4">
            <h2 className="font-cairo font-bold text-lg text-gray-800 mb-5">🩺 إضافة عيادة</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">اسم العيادة *</label>
                <input value={clinicForm.name}
                  onChange={e => setClinicForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="مثال: عيادة الأسنان" className="input" />
              </div>
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">التخصص</label>
                <select value={clinicForm.specialty}
                  onChange={e => setClinicForm(f => ({ ...f, specialty: e.target.value as MedicalSpecialty }))}
                  className="input">
                  {SPECIALTY_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
                </select>
              </div>

              {/* البحث عن طبيب */}
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">الطبيب المسؤول</label>
                {selectedDoctor ? (
                  <div className="flex items-center justify-between bg-teal-50 rounded-xl px-4 py-2.5">
                    <span className="font-cairo text-teal-700 text-sm font-semibold">👨‍⚕️ {selectedDoctor.name}</span>
                    <button onClick={() => setSelectedDoctor(null)} className="text-gray-400 text-sm">✕</button>
                  </div>
                ) : !newDoctorMode ? (
                  <>
                    <input value={doctorSearch} onChange={e => setDoctorSearch(e.target.value)}
                      placeholder="ابحث باسم الطبيب..." className="input mb-2" />
                    {doctorResults.length > 0 && (
                      <div className="border border-gray-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto mb-2">
                        {doctorResults.map(d => (
                          <button key={d.id} onClick={() => { setSelectedDoctor({ id: d.id, name: d.name }); setDoctorSearch('') }}
                            className="w-full text-right px-4 py-2.5 text-sm font-cairo hover:bg-teal-50 border-b border-gray-100 last:border-0">
                            {d.name}
                            <span className="text-xs text-gray-400 font-ibm me-2">{getSpecialtyLabel(d.specialty)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <button onClick={() => setNewDoctorMode(true)}
                      className="text-sm text-teal-600 font-cairo hover:underline">
                      + لم أجد الطبيب، أضف بياناته
                    </button>
                  </>
                ) : (
                  <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                    <p className="text-xs text-gray-500 font-ibm">بيانات الطبيب الجديد</p>
                    <input value={newDoctorForm.name}
                      onChange={e => setNewDoctorForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="اسم الطبيب *" className="input" />
                    <select value={newDoctorForm.specialty}
                      onChange={e => setNewDoctorForm(f => ({ ...f, specialty: e.target.value as MedicalSpecialty }))}
                      className="input">
                      {SPECIALTY_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
                    </select>
                    <input value={newDoctorForm.phone}
                      onChange={e => setNewDoctorForm(f => ({ ...f, phone: e.target.value }))}
                      placeholder="رقم الهاتف (اختياري)" className="input" dir="ltr" />
                    <button onClick={() => setNewDoctorMode(false)}
                      className="text-xs text-gray-400 font-cairo hover:underline">← العودة للبحث</button>
                  </div>
                )}
              </div>

              {/* مواعيد الطبيب */}
              <div>
                <label className="block text-sm font-cairo font-semibold text-gray-700 mb-2">مواعيد الطبيب</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {WEEK_DAYS.map(day => (
                    <button key={day} type="button" onClick={() => toggleClinicDay(day)}
                      className={`px-3 py-1.5 rounded-xl text-sm font-cairo border transition-colors ${
                        clinicForm.scheduleDays.includes(day)
                          ? 'bg-teal-500 border-teal-500 text-white'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-teal-300'
                      }`}>
                      {day}
                    </button>
                  ))}
                </div>
                {clinicForm.scheduleDays.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-600 font-cairo mb-1 block">من</label>
                      <input type="time" value={clinicForm.scheduleFrom}
                        onChange={e => setClinicForm(f => ({ ...f, scheduleFrom: e.target.value }))}
                        className="input" dir="ltr" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-600 font-cairo mb-1 block">إلى</label>
                      <input type="time" value={clinicForm.scheduleTo}
                        onChange={e => setClinicForm(f => ({ ...f, scheduleTo: e.target.value }))}
                        className="input" dir="ltr" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={handleAddClinic}
                  disabled={!clinicForm.name}
                  className="flex-1 btn-primary disabled:opacity-50">
                  إضافة العيادة
                </button>
                <button onClick={() => setClinicListingId(null)} className="flex-1 btn-outline">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── مكوّن نافذة التعديل ──────────────────────────────
function EditModal({ id, listing, onClose, onSuccess, states: _ }: any) {
  const [form,   setForm]   = useState({ name: '', phone: '', address: '' })
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const mapRef    = useRef<HTMLDivElement>(null)
  const leafletMap = useRef<any>(null)
  const markerRef  = useRef<any>(null)
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    if (!listing) return
    setForm({ name: listing.name, phone: listing.phone ?? '', address: listing.address ?? '' })
    setCoords(listing.lat ? { lat: listing.lat, lng: listing.lng } : null)
  }, [listing])

  useEffect(() => {
    if (!id || !mapRef.current || leafletMap.current) return
    import('leaflet').then((L) => {
      const center: [number, number] = listing?.lat ? [listing.lat, listing.lng] : [15.5519, 32.5324]
      const map = L.map(mapRef.current!, { center, zoom: 14 })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
      if (listing?.lat) markerRef.current = L.marker(center).addTo(map)
      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng
        if (markerRef.current) markerRef.current.setLatLng([lat, lng])
        else markerRef.current = L.marker([lat, lng]).addTo(map)
        setCoords({ lat, lng })
      })
      leafletMap.current = map
    })
    return () => { leafletMap.current?.remove(); leafletMap.current = null }
  }, [id])

  async function handleSave() {
    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('name',    form.name)
      fd.append('phone',   form.phone)
      fd.append('address', form.address)
      if (coords) { fd.append('lat', String(coords.lat)); fd.append('lng', String(coords.lng)) }
      await myListingsApi.update(id, fd)
      onSuccess()
    } catch (err: any) {
      setError(err.message ?? 'حدث خطأ')
    } finally {
      setLoading(false)
    }
  }

  if (!id || !listing) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <h2 className="font-cairo font-bold text-lg text-gray-800 mb-5">✏️ تعديل بيانات المكان</h2>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-ibm mb-4">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">الاسم</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">الهاتف</label>
            <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">العنوان</label>
            <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
              الموقع <span className="text-gray-400 font-normal text-xs">(انقر لتغيير الموقع)</span>
            </label>
            <div ref={mapRef} className="rounded-xl border border-gray-200 overflow-hidden" style={{ height: '200px' }} />
          </div>
          <p className="text-xs text-yellow-600 font-ibm bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
            ⚠️ التعديل سيُعيد المكان للمراجعة مجدداً
          </p>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} disabled={loading}
              className="flex-1 btn-primary disabled:opacity-50">
              {loading ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </button>
            <button onClick={onClose} className="flex-1 btn-outline">إلغاء</button>
          </div>
        </div>
      </div>
    </div>
  )
}
