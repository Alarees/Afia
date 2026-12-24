import { useDocumentMeta } from '../lib/useDocumentMeta'
import { listingPath } from '../lib/listingPath'
// src/pages/SearchPage.tsx
import { useState } from 'react'
import Pager from '@/components/common/Pager'
import { useSearchParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MedicalSpecialty, SPECIALTY_OPTIONS, WEEK_DAYS, getCategoryIcon, getCategoryLabel, getSpecialtyIcon, getSpecialtyLabel } from '@/shared/index'
import { searchApi } from '@/lib/api'

export default function SearchPage() {
  useDocumentMeta('نتائج البحث — عافية')
  const [params, setParams] = useSearchParams()

  const [q,           setQ]           = useState(params.get('q')           ?? '')
  const [specialty,   setSpecialty]   = useState(params.get('specialty')   ?? '')
  const [stateId,     setStateId]     = useState(params.get('stateId')     ?? '')
  const [cityId,      setCityId]      = useState(params.get('cityId')      ?? '')
  const [day,         setDay]         = useState(params.get('day')         ?? '')
  const [period,      setPeriod]      = useState(params.get('period')      ?? '')
  const [availNow,    setAvailNow]    = useState(params.get('availableNow') === 'true')
  const category = params.get('category') ?? ''
  const [submitted,   setSubmitted]   = useState(false)

  // النتائج تتبع الرابط: الفلاتر المطبقة ورقم الصفحة
  const searched = submitted || params.toString() !== ''
  const page     = Math.max(1, parseInt(params.get('page') || '1', 10) || 1)

  const { data: states } = useQuery({ queryKey: ['states'], queryFn: searchApi.getStates })
  const { data: cities } = useQuery({
    queryKey: ['cities', stateId],
    queryFn:  () => searchApi.getCities(stateId),
    enabled:  !!stateId,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['search', params.toString()],
    queryFn: () => searchApi.search({
      category:     category || undefined,
      q:            params.get('q') || undefined,
      specialty:    (params.get('specialty') || undefined) as MedicalSpecialty | undefined,
      stateId:      params.get('stateId') || undefined,
      cityId:       params.get('cityId') || undefined,
      day:          params.get('day') || undefined,
      period:       (params.get('period') || undefined) as 'morning' | 'evening' | undefined,
      availableNow: params.get('availableNow') === 'true' || undefined,
      page,
    }),
    enabled: searched,
  })

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    const next = new URLSearchParams()
    if (category)  next.set('category', category)
    if (q)         next.set('q', q)
    if (specialty) next.set('specialty', specialty)
    if (stateId)   next.set('stateId', stateId)
    if (cityId)    next.set('cityId', cityId)
    if (day)       next.set('day', day)
    if (period)    next.set('period', period)
    if (availNow)  next.set('availableNow', 'true')
    setParams(next)
  }

  function pageParams(n: number) {
    const next = new URLSearchParams(params)
    if (n > 1) next.set('page', String(n)); else next.delete('page')
    return next
  }

  function goToPage(n: number) {
    setSubmitted(true)
    setParams(pageParams(n))
    window.scrollTo({ top: 0 })
  }

  const pageHref = (n: number) => {
    const s = pageParams(n).toString()
    return s ? `/search?${s}` : '/search'
  }

  const doctors  = data?.results.doctors  ?? []
  const listings = data?.results.listings ?? []
  const total    = data?.results.total    ?? 0

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-cairo font-bold text-2xl text-gray-800 mb-6">🔍 البحث المتقدم</h1>

      {/* نموذج البحث */}
      <form onSubmit={handleSearch} className="card p-5 mb-8 space-y-4">
        <p className="text-sm text-gray-400 font-ibm">ابحث بأي مجموعة من المعايير</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="اسم المكان أو الطبيب..."
            className="input"
          />
          <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="input">
            <option value="">كل التخصصات</option>
            {SPECIALTY_OPTIONS.map(s => (
              <option key={s.value} value={s.value}>{s.icon} {s.label}</option>
            ))}
          </select>
          <select value={stateId} onChange={(e) => { setStateId(e.target.value); setCityId('') }} className="input">
            <option value="">كل الولايات</option>
            {states?.map(s => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
          </select>
          <select value={cityId} onChange={(e) => setCityId(e.target.value)} className="input" disabled={!stateId}>
            <option value="">كل المدن</option>
            {cities?.map(c => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
          </select>
          <select value={day} onChange={(e) => setDay(e.target.value)} className="input">
            <option value="">كل الأيام</option>
            {WEEK_DAYS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input">
            <option value="">كل الأوقات</option>
            <option value="morning">☀️ صباحي (قبل 12 ظهراً)</option>
            <option value="evening">🌙 مسائي (بعد 12 ظهراً)</option>
          </select>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availNow}
              onChange={(e) => setAvailNow(e.target.checked)}
              className="w-4 h-4 accent-teal-500"
            />
            <span className="text-sm font-cairo text-gray-700">🟢 متاح الآن فقط</span>
          </label>
        </div>

        <button type="submit" className="btn-primary w-full sm:w-auto px-8">
          {isLoading ? 'جاري البحث...' : 'بحث'}
        </button>
      </form>

      {/* النتائج */}
      {searched && (
        <div className="space-y-8">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
            </div>
          ) : total === 0 ? (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-cairo font-semibold text-gray-600">لا توجد نتائج</p>
              <p className="font-ibm text-sm text-gray-400 mt-1">جرّب تغيير معايير البحث</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-400 font-ibm">
                تم العثور على <span className="font-semibold text-teal-600">{total}</span> نتيجة
              </p>

              {/* قسم الأطباء */}
              {doctors.length > 0 && (
                <section>
                  <h2 className="font-cairo font-bold text-lg text-gray-700 mb-3 flex items-center gap-2">
                    👨‍⚕️ الأطباء
                  </h2>
                  <div className="space-y-3">
                    {doctors.map((doctor) => (
                      <div key={doctor.id} className="card p-4 flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center text-2xl shrink-0">
                          👨‍⚕️
                        </div>
                        <div className="flex-1">
                          <h3 className="font-cairo font-bold text-gray-800">{doctor.name}</h3>
                          <p className="text-sm text-gray-500 font-ibm">
                            {getSpecialtyIcon(doctor.specialty)} {getSpecialtyLabel(doctor.specialty)}
                          </p>
                          {doctor.clinicDoctors.map((cd: any) => (
                            <div key={cd.id} className="mt-2 text-sm">
                              <Link
                                to={listingPath({ id: cd.clinic?.listing?.id ?? '', name: cd.clinic?.listing?.name ?? '' })}
                                className="text-teal-600 hover:underline font-cairo"
                              >
                                📍 {cd.clinic?.listing?.name}
                              </Link>
                              {cd.schedule && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {cd.schedule.days.slice(0, 3).map((d: string) => (
                                    <span key={d} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-200 font-ibm">{d}</span>
                                  ))}
                                  <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full border border-teal-200 font-ibm">
                                    {cd.schedule.timeFrom} — {cd.schedule.timeTo}
                                  </span>
                                  {cd.isAvailableNow && (
                                    <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-cairo font-semibold">🟢 متاح الآن</span>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* قسم المراكز */}
              {listings.length > 0 && (
                <section>
                  <h2 className="font-cairo font-bold text-lg text-gray-700 mb-3 flex items-center gap-2">
                    🏥 المراكز والصيدليات
                  </h2>
                  <div className="space-y-3">
                    {listings.map((listing) => (
                      <Link key={listing.id} to={listingPath(listing)} className="card p-4 flex items-center gap-4 hover:border-teal-300 group">
                        <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-2xl shrink-0 group-hover:bg-teal-100 transition-colors">
                          {listing.logoUrl
                            ? <img src={listing.logoUrl} className="w-10 h-10 object-contain rounded-lg" alt="" />
                            : getCategoryIcon(listing.category)
                          }
                        </div>
                        <div className="flex-1">
                          <h3 className="font-cairo font-bold text-gray-800 group-hover:text-teal-700 transition-colors">
                            {listing.name}
                          </h3>
                          <p className="text-xs text-gray-400 font-ibm mt-0.5">
                            📍 {[listing.city?.nameAr, listing.state?.nameAr].filter(Boolean).join(' — ')}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <span className="badge badge-teal text-xs">{getCategoryLabel(listing.category)}</span>
                            {listing.clinicsCount > 0 && <span className="badge badge-purple text-xs">🩺 {listing.clinicsCount} تخصص</span>}
                            <span className={`badge text-xs ${listing.isAvailableNow ? 'badge-green' : 'badge-gray'}`}>
                              {listing.isAvailableNow ? '🟢 مفتوح' : '🔴 مغلق'}
                            </span>
                          </div>
                        </div>
                        <span className="text-teal-500 text-xl shrink-0">←</span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <Pager page={page} pageCount={data?.pagination.pages ?? 0} href={pageHref} onChange={goToPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
