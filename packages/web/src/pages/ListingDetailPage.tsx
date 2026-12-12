import { idFromParam } from '../lib/listingPath'
import { useDocumentMeta } from '../lib/useDocumentMeta'
// src/pages/ListingDetailPage.tsx
import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getCategoryLabel, getCategoryIcon,
  getSpecialtyLabel, getSpecialtyIcon,
  formatPhone, isAvailableNow,
} from '@/shared/index'
import { listingsApi, freePromotionsApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import MapView from '@/components/common/MapView'

export default function ListingDetailPage() {
  const { id: idParam = '' } = useParams<{ id: string }>()
  const id = idFromParam(idParam)
  const { isAuth, user } = useAuthStore()
  const qc = useQueryClient()

  // حالة العرض المجاني
  const [showPromoForm, setShowPromoForm] = useState(false)
  const [promoForm, setPromoForm] = useState({ title: '', description: '', endDate: '' })
  const [promoError, setPromoError] = useState('')

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing', id],
    queryFn:  () => listingsApi.getById(id!),
    enabled:  !!id,
  })

  const promoMut = useMutation({
    mutationFn: () => freePromotionsApi.create({
      listingId:   id!,
      title:       promoForm.title,
      description: promoForm.description || undefined,
      endDate:     promoForm.endDate     || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['listing', id] })
      setShowPromoForm(false)
      setPromoForm({ title: '', description: '', endDate: '' })
    },
    onError: (err: any) => setPromoError(err.message ?? 'حدث خطأ'),
  })

  useDocumentMeta(
    listing ? `${listing.name} — ${listing.city?.nameAr ?? listing.state?.nameAr ?? 'السودان'} — عافية` : 'عافية',
    listing ? `${listing.name}: ${listing.category === 'PHARMACY' ? 'صيدلية' : listing.category === 'HOSPITAL' ? 'مستشفى' : 'مركز صحي'} في ${listing.city?.nameAr ?? listing.state?.nameAr ?? 'السودان'}.` : undefined
  )
  if (isLoading) return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
      <div className="skeleton h-32 rounded-2xl" />
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  )

  if (!listing) return (
    <div className="text-center py-20">
      <p className="text-4xl mb-3">😕</p>
      <p className="font-cairo font-bold text-gray-700">المكان غير موجود</p>
      <Link to="/" className="btn-primary mt-4 inline-block">العودة للرئيسية</Link>
    </div>
  )

  const isOpen = listing.isAvailableNow
  const pins = listing.lat && listing.lng
    ? [{ id: listing.id, lat: listing.lat, lng: listing.lng, label: listing.name, isOpen }]
    : []

  // هل المستخدم هو صاحب المكان؟
  const isOwner = isAuth && listing.submittedById === user?.id

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

      {/* مسار التنقل */}
      <nav className="text-sm text-gray-400 font-ibm mb-5 flex items-center gap-2 flex-wrap">
        <Link to="/" className="hover:text-teal-600">الرئيسية</Link>
        <span>/</span>
        <Link to="/health-centers" className="hover:text-teal-600">المراكز</Link>
        <span>/</span>
        <span className="text-gray-600 truncate">{listing.name}</span>
      </nav>

      {/* رأس الصفحة */}
      <div className="card p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 flex items-center justify-center shrink-0 text-3xl">
            {listing.logoUrl
              ? <img src={listing.logoUrl} alt={listing.name} className="w-14 h-14 object-contain rounded-xl" />
              : getCategoryIcon(listing.category)
            }
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-cairo font-extrabold text-2xl text-gray-800 mb-2">{listing.name}</h1>
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="badge badge-teal">
                {getCategoryIcon(listing.category)} {getCategoryLabel(listing.category)}
              </span>
              {listing.clinicsCount > 0 && (
                <span className="badge badge-purple">🩺 {listing.clinicsCount} تخصص</span>
              )}
              {listing.doctorsCount > 0 && (
                <span className="badge badge-gray">👨‍⚕️ {listing.doctorsCount} طبيب</span>
              )}
              {listing.clinics && listing.clinics.length > 0 && (
                <span className={`badge ${isOpen ? 'badge-green' : 'badge-gray'}`}>
                  {isOpen ? '🟢 مفتوح الآن' : '🔴 مغلق حالياً'}
                </span>
              )}
              {/* مواعيد المكان */}
              {listing.schedule && (
                <span className="badge badge-teal">
                  🕐 {listing.schedule.days?.slice(0,3).join('، ')}
                  {listing.schedule.days?.length > 3 ? ` +${listing.schedule.days.length - 3}` : ''}
                  {' | '}{listing.schedule.timeFrom}—{listing.schedule.timeTo}
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {listing.phone && (
                <a href={`tel:${listing.phone}`}
                  className="flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700 font-ibm">
                  📞 {formatPhone(listing.phone)}
                </a>
              )}
              {(listing.city || listing.state) && (
                <p className="flex items-center gap-2 text-sm text-gray-500 font-ibm">
                  📍 {[listing.city?.nameAr, listing.state?.nameAr].filter(Boolean).join(' — ')}
                  {listing.address && ` | ${listing.address}`}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* الخريطة */}
      {pins.length > 0 && (
        <div className="mb-6">
          <MapView pins={pins} height="260px" center={[listing.lat!, listing.lng!]} zoom={15} />
          <a href={`https://maps.google.com/?q=${listing.lat},${listing.lng}`}
            target="_blank" rel="noreferrer"
            className="block text-center mt-2 text-sm text-teal-600 hover:text-teal-700 font-ibm">
            🗺️ فتح في خرائط جوجل
          </a>
        </div>
      )}

      {/* ── العيادات — تظهر دائماً بدون بحث ── */}
      {listing.clinics && listing.clinics.length > 0 && (
        <section className="mb-6">
          <h2 className="section-title">🩺 العيادات والتخصصات</h2>
          <div className="space-y-3">
            {listing.clinics.map((clinic: any) => (
              <ClinicCard key={clinic.id} clinic={clinic} />
            ))}
          </div>
        </section>
      )}

      {/* ── العروض ── */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title mb-0">📢 العروض الحالية</h2>
          {/* زر إضافة عرض مجاني لصاحب المكان */}
          {isOwner && listing.status === 'APPROVED' && (
            <button onClick={() => setShowPromoForm(v => !v)}
              className="btn-ghost text-sm">
              + إضافة عرض مجاني
            </button>
          )}
        </div>

        {/* نموذج إضافة عرض */}
        {showPromoForm && (
          <div className="card p-5 mb-4 border-teal-200">
            <h3 className="font-cairo font-semibold text-gray-700 mb-3">عرض مجاني جديد</h3>
            {promoError && (
              <p className="text-red-600 text-sm font-ibm mb-3">{promoError}</p>
            )}
            <div className="space-y-3">
              <input value={promoForm.title}
                onChange={e => setPromoForm(f => ({ ...f, title: e.target.value }))}
                placeholder="عنوان العرض *" className="input" />
              <textarea value={promoForm.description}
                onChange={e => setPromoForm(f => ({ ...f, description: e.target.value }))}
                placeholder="وصف العرض (اختياري)" rows={2} className="input resize-none" />
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 font-ibm block mb-1">تاريخ الانتهاء (اختياري)</label>
                  <input type="date" value={promoForm.endDate}
                    onChange={e => setPromoForm(f => ({ ...f, endDate: e.target.value }))}
                    className="input" dir="ltr" />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => promoMut.mutate()}
                  disabled={!promoForm.title || promoMut.isPending}
                  className="btn-primary flex-1 disabled:opacity-50">
                  {promoMut.isPending ? 'جاري...' : 'نشر العرض'}
                </button>
                <button onClick={() => setShowPromoForm(false)} className="btn-outline px-5">إلغاء</button>
              </div>
            </div>
          </div>
        )}

        {listing.promotions && listing.promotions.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {listing.promotions.map((promo: any) => (
              <div key={promo.id} className="bg-gradient-to-br from-teal-600 to-teal-500 rounded-2xl p-4 text-white relative overflow-hidden">
                {promo.type === 'PAID' && (
                  <span className="absolute top-3 left-3 bg-yellow-400 text-yellow-900 text-xs font-cairo font-bold px-2 py-0.5 rounded-full">
                    مميز
                  </span>
                )}
                <h4 className="font-cairo font-bold mt-3 mb-1">{promo.title}</h4>
                {promo.description && <p className="text-teal-100 text-sm font-ibm">{promo.description}</p>}
                {promo.endDate && (
                  <p className="text-teal-200 text-xs mt-2 font-ibm">
                    ساري حتى: {new Date(promo.endDate).toLocaleDateString('ar-SD')}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 font-ibm">لا توجد عروض حالياً</p>
        )}
      </section>

      {/* الإبلاغ */}
      <div className="text-center py-4 border-t border-gray-100">
        <p className="text-sm text-gray-400 font-ibm">
          المعلومات غير دقيقة؟{' '}
          <button className="text-teal-600 hover:underline">أبلغ عن خطأ</button>
        </p>
      </div>
    </div>
  )
}

// ── مكوّن بطاقة العيادة ──────────────────────────────
function ClinicCard({ clinic }: { clinic: any }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="card overflow-hidden">
      {/* رأس العيادة */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 bg-teal-50 border-b border-teal-100 hover:bg-teal-100 transition-colors"
      >
        <h3 className="font-cairo font-bold text-gray-800 flex items-center gap-2 text-sm">
          <span>{getSpecialtyIcon(clinic.specialty)}</span>
          {clinic.name}
          <span className="badge badge-teal text-xs">{getSpecialtyLabel(clinic.specialty)}</span>
        </h3>
        <div className="flex items-center gap-2">
          <span className={`badge text-xs ${clinic.isAvailableNow ? 'badge-green' : 'badge-gray'}`}>
            {clinic.isAvailableNow ? '🟢 مفتوحة' : '🔴 مغلقة'}
          </span>
          <span className="text-gray-400 text-sm">{expanded ? '▲' : '▼'}</span>
        </div>
      </button>

      {/* الأطباء — تظهر عند التوسيع */}
      {expanded && (
        <div className="p-4 space-y-3">
          {clinic.clinicDoctors.length === 0 ? (
            <p className="text-sm text-gray-400 font-ibm">لم يُضف أطباء لهذه العيادة بعد</p>
          ) : (
            clinic.clinicDoctors.map((cd: any) => (
              <div key={cd.id} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-xl shrink-0">
                  👨‍⚕️
                </div>
                <div>
                  <p className="font-cairo font-semibold text-gray-800 text-sm">{cd.doctor.name}</p>
                  <p className="text-xs text-gray-400 font-ibm">{getSpecialtyLabel(cd.doctor.specialty)}</p>
                  {cd.schedule && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {cd.schedule.days.map((day: string) => (
                        <span key={day} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-ibm border border-green-200">
                          {day}
                        </span>
                      ))}
                      <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-ibm border border-teal-200">
                        {cd.schedule.timeFrom} — {cd.schedule.timeTo}
                      </span>
                      {cd.isAvailableNow && (
                        <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-cairo font-semibold">
                          🟢 متاح الآن
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
