import { useDocumentMeta } from '../lib/useDocumentMeta'
// src/pages/HomePage.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MedicalSpecialty, SPECIALTY_META } from '@/shared/index'
import { listingsApi, promotionsApi, clinicsApi } from '@/lib/api'
import ListingCard from '@/components/common/ListingCard'
import SpecialtyGrid from '@/components/common/SpecialtyGrid'

// التخصصات المعروضة في الشريط السريع للصفحة الرئيسية
const QUICK_SPECIALTIES: MedicalSpecialty[] = [
  MedicalSpecialty.DENTISTRY,
  MedicalSpecialty.PEDIATRICS,
  MedicalSpecialty.CARDIOLOGY,
  MedicalSpecialty.OPHTHALMOLOGY,
  MedicalSpecialty.ORTHOPEDICS,
]

export default function HomePage() {
  useDocumentMeta('عافية — الدليل الصحي السوداني')
  const navigate = useNavigate()
  const [searchText, setSearchText] = useState('')
  const [category,   setCategory]   = useState<'health' | 'pharmacy'>('health')

  const { data: featured }   = useQuery({ queryKey: ['featured'],   queryFn: promotionsApi.getFeatured })
  const { data: latest }     = useQuery({ queryKey: ['latest'],     queryFn: () => listingsApi.getAll({ limit: 8 }) })
  const { data: specialties } = useQuery({ queryKey: ['specialties'], queryFn: clinicsApi.getSpecialties })

  const specialtyCounts = specialties?.reduce((acc, s) => {
    acc[s.specialty] = s.count
    return acc
  }, {} as Record<string, number>)

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchText) params.set('q', searchText)
    params.set('category', category === 'pharmacy' ? 'PHARMACY' : 'HEALTH')
    navigate(`/search?${params}`)
  }

  function handleSpecialty(specialty: MedicalSpecialty | undefined) {
    if (specialty) navigate(`/clinics?specialty=${specialty}`)
  }

  return (
    <div>
      {/* ── Hero ── */}
      <section className="bg-gradient-to-b from-teal-600 to-teal-500 text-white py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="font-cairo font-extrabold text-4xl sm:text-5xl mb-3 leading-tight">
            ابحث عن أقرب مركز صحي
          </h1>
          <p className="font-ibm text-teal-100 text-lg mb-8">
            دليلك الصحي الشامل في السودان — مراكز صحية، مستشفيات، صيدليات، وأطباء
          </p>

          {/* شريط البحث */}
          <form onSubmit={handleSearch} className="w-full bg-white rounded-2xl p-2 flex flex-col sm:flex-row gap-2 shadow-xl max-w-2xl mx-auto min-w-0">
            {/* تبديل الفئة */}
            <div className="flex bg-gray-100 rounded-xl p-1 w-full sm:w-auto sm:shrink-0">
              <button
                type="button"
                onClick={() => setCategory('health')}
                className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-lg text-sm font-cairo transition-colors ${
                  category === 'health' ? 'bg-teal-500 text-white shadow' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                🏥 مراكز
              </button>
              <button
                type="button"
                onClick={() => setCategory('pharmacy')}
                className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-lg text-sm font-cairo transition-colors ${
                  category === 'pharmacy' ? 'bg-teal-500 text-white shadow' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                💊 صيدليات
              </button>
            </div>

            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="ابحث باسم المكان أو الطبيب..."
              className="w-full sm:flex-1 min-w-0 px-4 py-2.5 sm:py-2 text-gray-800 bg-transparent outline-none font-ibm text-sm"
            />

            <button type="submit" className="btn-primary w-full sm:w-auto sm:shrink-0 py-2.5 sm:py-2">
              بحث
            </button>
          </form>

          {/* روابط سريعة */}
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <span className="text-teal-200 text-sm font-ibm">بحث سريع:</span>
            {QUICK_SPECIALTIES.map((sp) => (
              <button
                key={sp}
                onClick={() => handleSpecialty(sp)}
                className="text-sm bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full font-cairo transition-colors"
              >
                {SPECIALTY_META[sp].icon} {SPECIALTY_META[sp].label}
              </button>
            ))}
            <button
              onClick={() => navigate('/search?availableNow=true')}
              className="text-sm bg-green-500/80 hover:bg-green-500 px-3 py-1 rounded-full font-cairo transition-colors"
            >
              🟢 متاح الآن
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">

        {/* ── العروض المميزة ── */}
        {featured && featured.length > 0 && (
          <section>
            <div className="flex justify-between items-center mb-5">
              <h2 className="section-title mb-0">العروض والإعلانات المميزة</h2>
              <button onClick={() => navigate('/promotions')} className="btn-ghost text-sm">
                عرض الكل ←
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {featured.map((promo) => (
                <div key={promo.id} className="relative bg-gradient-to-br from-teal-600 to-teal-500 rounded-2xl p-5 text-white overflow-hidden">
                  <span className="absolute top-3 left-3 bg-yellow-400 text-yellow-900 text-xs font-cairo font-bold px-2 py-1 rounded-full">
                    مميز
                  </span>
                  <h3 className="font-cairo font-bold text-base mt-4 mb-1">
                    {promo.listing?.name}
                  </h3>
                  <p className="font-ibm text-teal-100 text-sm">{promo.title}</p>
                  {promo.description && (
                    <p className="font-ibm text-teal-200 text-xs mt-1">{promo.description}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── تصفح بالتخصص ── */}
        <section>
          <div className="flex justify-between items-center mb-5">
            <h2 className="section-title mb-0">تصفح بالتخصص الطبي</h2>
            <button onClick={() => navigate('/clinics')} className="btn-ghost text-sm">
              جميع التخصصات ←
            </button>
          </div>
          <SpecialtyGrid counts={specialtyCounts} onSelect={handleSpecialty} />
        </section>

        {/* ── آخر المراكز ── */}
        <section>
          <div className="flex justify-between items-center mb-5">
            <h2 className="section-title mb-0">آخر المراكز المضافة</h2>
            <button onClick={() => navigate('/health-centers')} className="btn-ghost text-sm">
              عرض الكل ←
            </button>
          </div>
          {latest?.data ? (
            <div className="cards-grid">
              {latest.data.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="cards-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-32" />
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}
