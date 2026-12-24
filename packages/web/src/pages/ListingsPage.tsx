import { useDocumentMeta } from '../lib/useDocumentMeta'
// src/pages/ListingsPage.tsx
import { useState, useEffect } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import ReactPaginate from 'react-paginate'
import { useQuery } from '@tanstack/react-query'
import { ListingCategory, MedicalSpecialty, SPECIALTY_OPTIONS, WEEK_DAYS } from '@/shared/index'
import { listingsApi, searchApi } from '@/lib/api'
import ListingCard from '@/components/common/ListingCard'
import MapView from '@/components/common/MapView'

interface Props {
  category?: 'health' | 'pharmacy'
}

const PAGE_SIZE = 24
const LINK = 'block min-w-10 text-center px-3 py-2 rounded-xl border border-teal-100 bg-white text-teal-700 hover:bg-teal-50 cursor-pointer'

export default function ListingsPage({ category }: Props) {
  useDocumentMeta((category === 'pharmacy' ? 'الصيدليات — عافية' : 'المراكز الصحية — عافية'))
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const [selectedId, setSelectedId] = useState<string>()
  const [showMap, setShowMap]       = useState(true)

  const stateId      = params.get('stateId')    || ''
  const cityId       = params.get('cityId')     || ''
  const specialty    = params.get('specialty')  || ''
  const day          = params.get('day')        || ''
  const availableNow = params.get('availableNow') === 'true'
  const searchText   = params.get('q')          || ''
  const page         = Math.max(1, parseInt(params.get('page') || '1', 10) || 1)

  const { data: states } = useQuery({ queryKey: ['states'], queryFn: searchApi.getStates })
  const { data: cities } = useQuery({
    queryKey: ['cities', stateId],
    queryFn:  () => searchApi.getCities(stateId),
    enabled:  !!stateId,
  })

  // المراكز الصحية = مركز + مستشفى (بدون الصيدليات)، الصيدليات = PHARMACY فقط
  const catFilter: string | undefined =
    category === 'pharmacy' ? ListingCategory.PHARMACY
    : category === 'health' ? 'HEALTH'
    : undefined

  const { data, isLoading } = useQuery({
    queryKey: ['listings', category, stateId, cityId, specialty, day, availableNow, searchText, page],
    queryFn:  () => listingsApi.getAll({
      search:   searchText || undefined,
      category: catFilter,
      stateId:  stateId  || undefined,
      cityId:   cityId   || undefined,
      specialty:    specialty || undefined,
      day:          day       || undefined,
      availableNow: availableNow || undefined,
      page,
      limit:    PAGE_SIZE,
    }),
  })

  function setParam(key: string, val: string) {
    const next = new URLSearchParams(params)
    if (val) next.set(key, val); else next.delete(key)
    next.delete('page') // تغيير الفلتر يعيدنا للصفحة الأولى
    setParams(next)
  }

  // روابط حقيقية (href) حتى تتمكن محركات البحث من تتبعها
  function pageHref(n: number) {
    const next = new URLSearchParams(params)
    if (n > 1) next.set('page', String(n)); else next.delete('page')
    const s = next.toString()
    return s ? `${pathname}?${s}` : pathname
  }

  function goToPage(n: number) {
    const next = new URLSearchParams(params)
    if (n > 1) next.set('page', String(n)); else next.delete('page')
    setParams(next)
    setSelectedId(undefined)
    window.scrollTo({ top: 0 })
  }

  const pageCount = data?.pagination.pages ?? 0
  const listings = data?.data ?? []
  const pins = listings
    .filter(l => l.lat && l.lng)
    .map(l => ({
      id: l.id, lat: l.lat!, lng: l.lng!,
      label: l.name, isOpen: l.isAvailableNow,
    }))

  const title = category === 'pharmacy' ? '💊 الصيدليات'
    : category === 'health' ? '🏥 المراكز الصحية والمستشفيات'
    : '🏥 جميع المراكز'

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* العنوان */}
      <div className="mb-6">
        <h1 className="font-cairo font-bold text-2xl text-gray-800">{title}</h1>
        <p className="text-gray-400 text-sm font-ibm mt-1">{data?.pagination.total ?? 0} نتيجة</p>
      </div>

      {/* الفلاتر */}
      <div className="bg-white border border-teal-100 rounded-2xl p-4 mb-6 space-y-3">
        <div className="flex flex-wrap gap-3">
          {/* بحث */}
          <input
            value={searchText}
            onChange={(e) => setParam('q', e.target.value)}
            placeholder="ابحث باسم المكان أو الطبيب..."
            className="input flex-1 min-w-48"
          />

          {/* الولاية */}
          <select value={stateId} onChange={(e) => setParam('stateId', e.target.value)} className="input w-44">
            <option value="">كل الولايات</option>
            {states?.map(s => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
          </select>

          {/* المدينة */}
          {stateId && (
            <select value={cityId} onChange={(e) => setParam('cityId', e.target.value)} className="input w-44">
              <option value="">كل المدن</option>
              {cities?.map(c => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
            </select>
          )}

          {/* التخصص (للمراكز فقط) */}
          {category !== 'pharmacy' && (
            <select value={specialty} onChange={(e) => setParam('specialty', e.target.value)} className="input w-44">
              <option value="">كل التخصصات</option>
              {SPECIALTY_OPTIONS.map(s => (
                <option key={s.value} value={s.value}>{s.icon} {s.label}</option>
              ))}
            </select>
          )}

          {/* اليوم */}
          <select value={day} onChange={(e) => setParam('day', e.target.value)} className="input w-40">
            <option value="">كل الأيام</option>
            {WEEK_DAYS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* شارات سريعة */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setParam('availableNow', availableNow ? '' : 'true')}
            className={`badge text-xs cursor-pointer transition-colors ${
              availableNow ? 'bg-green-500 text-white border-green-500' : 'badge-gray hover:badge-green'
            }`}
          >
            🟢 متاح الآن
          </button>
          <button
            onClick={() => setShowMap(!showMap)}
            className="badge badge-teal text-xs cursor-pointer"
          >
            {showMap ? '🗺️ إخفاء الخريطة' : '🗺️ إظهار الخريطة'}
          </button>
        </div>
      </div>

      {/* المحتوى */}
      <div className="flex gap-6">

        {/* القائمة */}
        <div className="flex-1 min-w-0">
          {isLoading ? (
            <div className="cards-grid">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-36" />)}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-cairo font-semibold text-gray-600">لا توجد نتائج</p>
              <p className="font-ibm text-sm mt-1">جرّب تغيير معايير البحث</p>
            </div>
          ) : (
            <div className="cards-grid">
              {listings.map((l) => (
                <div
                  key={l.id}
                  className={selectedId === l.id ? 'ring-2 ring-teal-400 rounded-2xl' : ''}
                  onClick={() => setSelectedId(l.id)}
                >
                  <ListingCard listing={l} />
                </div>
              ))}
            </div>
          )}

          {pageCount > 1 && (
            <ReactPaginate
              pageCount={pageCount}
              forcePage={Math.min(page, pageCount) - 1}
              onPageChange={({ selected }) => goToPage(selected + 1)}
              hrefBuilder={pageHref}
              pageRangeDisplayed={2}
              marginPagesDisplayed={1}
              previousLabel="السابق"
              nextLabel="التالي"
              breakLabel="…"
              containerClassName="flex flex-wrap items-center justify-center gap-1 mt-8 font-cairo text-sm"
              pageLinkClassName={LINK}
              previousLinkClassName={LINK}
              nextLinkClassName={LINK}
              breakLinkClassName="px-2 text-gray-400"
              activeLinkClassName="!bg-teal-500 !text-white !border-teal-500"
              disabledClassName="opacity-40 pointer-events-none"
            />
          )}
        </div>

        {/* الخريطة */}
        {showMap && (
          <div className="hidden lg:block w-80 shrink-0 sticky top-24 self-start">
            <MapView
              pins={pins}
              height="560px"
              selectedPin={selectedId}
              onPinClick={(id) => setSelectedId(id)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
