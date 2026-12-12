import { useDocumentMeta } from '../lib/useDocumentMeta'
import { listingPath } from '../lib/listingPath'
// src/pages/ClinicsPage.tsx
import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  MedicalSpecialty,
  SPECIALTY_OPTIONS,
  WEEK_DAYS,
  getCategoryIcon,
  getSpecialtyLabel,
  getSpecialtyIcon,
} from '@/shared/index'
import { clinicsApi, searchApi } from '@/lib/api'

export default function ClinicsPage() {
  useDocumentMeta('العيادات حسب التخصص — عافية')
  const [params, setParams] = useSearchParams()
  const specialty  = (params.get('specialty') as MedicalSpecialty) || undefined
  const stateId    = params.get('stateId')    || ''
  const day        = params.get('day')        || ''
  const period     = params.get('period')     || ''
  const availNow   = params.get('availableNow') === 'true'

  function setParam(key: string, val: string) {
    const next = new URLSearchParams(params)
    if (val) next.set(key, val); else next.delete(key)
    setParams(next)
  }

  const { data: states } = useQuery({
    queryKey: ['states'],
    queryFn:  searchApi.getStates,
  })

  const { data: specialtyCounts } = useQuery({
    queryKey: ['specialties'],
    queryFn:  clinicsApi.getSpecialties,
  })

  const { data: listings, isLoading } = useQuery({
    queryKey: ['clinics', specialty, stateId, day, period, availNow],
    queryFn:  () => clinicsApi.getAll({
      specialty:    specialty,
      stateId:      stateId  || undefined,
      day:          day      || undefined,
      period:       period as 'morning' | 'evening' || undefined,
      availableNow: availNow || undefined,
    }),
  })

  const counts = specialtyCounts?.reduce((acc, s) => {
    acc[s.specialty] = s.count; return acc
  }, {} as Record<string, number>)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* العنوان */}
      <div className="mb-6">
        <h1 className="font-cairo font-bold text-2xl text-gray-800">🩺 العيادات والتخصصات</h1>
        <p className="text-gray-400 text-sm font-ibm mt-1">
          تصفح العيادات في المراكز الصحية والمستشفيات حسب التخصص الطبي
        </p>
      </div>

      {/* شبكة التخصصات */}
      <div className="card p-5 mb-6">
        <p className="font-cairo font-semibold text-gray-700 text-sm mb-4">اختر التخصص</p>
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-2">
          {SPECIALTY_OPTIONS.map(({ value, label, icon }) => {
            const count  = counts?.[value]
            const active = specialty === value
            return (
              <button
                key={value}
                onClick={() => setParam('specialty', active ? '' : value)}
                className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border transition-all text-center ${
                  active
                    ? 'bg-teal-500 border-teal-500 text-white shadow-md scale-105'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-teal-300 hover:bg-teal-50'
                }`}
              >
                <span className="text-xl leading-none">{icon}</span>
                <span className="text-xs font-cairo leading-tight line-clamp-2">{label}</span>
                {count !== undefined && (
                  <span className={`text-xs font-ibm ${active ? 'text-teal-100' : 'text-gray-400'}`}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* الفلاتر الإضافية */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select value={stateId} onChange={(e) => setParam('stateId', e.target.value)} className="input w-44">
          <option value="">كل الولايات</option>
          {states?.map(s => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
        </select>
        <select value={day} onChange={(e) => setParam('day', e.target.value)} className="input w-40">
          <option value="">كل الأيام</option>
          {WEEK_DAYS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={period} onChange={(e) => setParam('period', e.target.value)} className="input w-44">
          <option value="">كل الأوقات</option>
          <option value="morning">☀️ صباحي</option>
          <option value="evening">🌙 مسائي</option>
        </select>
        <button
          onClick={() => setParam('availableNow', availNow ? '' : 'true')}
          className={`badge text-xs px-4 py-2.5 cursor-pointer transition-colors ${
            availNow ? 'bg-green-500 text-white border-green-500' : 'badge-gray hover:bg-green-50 hover:text-green-700'
          }`}
        >
          🟢 متاح الآن
        </button>
      </div>

      {/* العنوان الفرعي للنتائج */}
      {specialty && (
        <div className="flex items-center gap-3 mb-4">
          <h2 className="font-cairo font-bold text-lg text-gray-800">
            {getSpecialtyIcon(specialty)} عيادات {getSpecialtyLabel(specialty)}
          </h2>
          {listings && (
            <span className="badge badge-teal">{listings.length} مركز</span>
          )}
        </div>
      )}

      {/* النتائج */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
      ) : !listings || listings.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-5xl mb-3">🩺</p>
          <p className="font-cairo font-semibold text-gray-600">
            {specialty ? 'لا توجد عيادات لهذا التخصص' : 'اختر تخصصاً لعرض العيادات'}
          </p>
          <p className="font-ibm text-sm text-gray-400 mt-1">
            {specialty ? 'جرّب تغيير الولاية أو إلغاء فلتر متاح الآن' : 'أو استخدم الفلاتر أعلاه'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => (
            <div key={listing.id} className="card overflow-hidden">

              {/* رأس المركز */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center text-xl shrink-0">
                  {listing.logoUrl
                    ? <img src={listing.logoUrl} className="w-9 h-9 object-contain rounded-lg" alt="" />
                    : getCategoryIcon(listing.category)
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    to={listingPath(listing)}
                    className="font-cairo font-bold text-gray-800 hover:text-teal-600 transition-colors"
                  >
                    {listing.name}
                  </Link>
                  <p className="text-xs text-gray-400 font-ibm mt-0.5">
                    📍 {[listing.city?.nameAr, listing.state?.nameAr].filter(Boolean).join(' — ')}
                  </p>
                </div>
                <Link
                  to={listingPath(listing)}
                  className="btn-ghost text-sm shrink-0"
                >
                  تفاصيل المركز ←
                </Link>
              </div>

              {/* العيادات المطابقة */}
              <div className="divide-y divide-gray-50">
                {listing.clinics
                  .filter((c: any) => !specialty || c.specialty === specialty)
                  .map((clinic: any) => (
                    <div key={clinic.id} className="px-5 py-3">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-cairo font-semibold text-gray-700 text-sm flex items-center gap-2">
                          {getSpecialtyIcon(clinic.specialty)} {clinic.name}
                        </h3>
                        <span className={`badge text-xs ${clinic.isAvailableNow ? 'badge-green' : 'badge-gray'}`}>
                          {clinic.isAvailableNow ? '🟢 مفتوحة' : '🔴 مغلقة'}
                        </span>
                      </div>

                      {/* الأطباء */}
                      <div className="flex flex-wrap gap-2">
                        {clinic.clinicDoctors.map((cd: any) => (
                          <div key={cd.id} className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
                            <span className="text-base">👨‍⚕️</span>
                            <div>
                              <p className="text-xs font-cairo font-semibold text-gray-700">{cd.doctor.name}</p>
                              {cd.schedule && (
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  {cd.schedule.days.slice(0, 2).map((d: string) => (
                                    <span key={d} className="text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded-full border border-green-100 font-ibm">
                                      {d}
                                    </span>
                                  ))}
                                  {cd.schedule.days.length > 2 && (
                                    <span className="text-xs text-gray-400 font-ibm">+{cd.schedule.days.length - 2}</span>
                                  )}
                                  <span className="text-xs bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded-full border border-teal-100 font-ibm">
                                    {cd.schedule.timeFrom}—{cd.schedule.timeTo}
                                  </span>
                                  {cd.isAvailableNow && (
                                    <span className="text-xs bg-green-500 text-white px-1.5 py-0.5 rounded-full font-cairo">🟢</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                        {clinic.clinicDoctors.length === 0 && (
                          <p className="text-xs text-gray-400 font-ibm">لم يُضف أطباء بعد</p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
