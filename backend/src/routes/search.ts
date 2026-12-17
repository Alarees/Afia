// src/routes/search.ts
import { Router, Response } from 'express'
import { prisma } from '../config/database'
import { MedicalSpecialty, ListingStatus, ListingCategory } from '@prisma/client'
import { isAvailableNow, isAvailableOnDay, isAvailableAtPeriod, Schedule } from '../utils/schedule'
import { categoryWhere } from '../utils/categories'

const router = Router()

// ── GET /search — البحث المتقدم المركّب
//
// Query params:
//   q           — نص حر (اسم مكان أو طبيب)
//   category    — HEALTH_CENTER | HOSPITAL | PHARMACY | HEALTH (مركز + مستشفى) — وتُقبل قائمة بفواصل
//   specialty   — تخصص طبي
//   stateId     — الولاية
//   cityId      — المدينة
//   day         — يوم العمل (السبت، الأحد...)
//   period      — morning | evening
//   availableNow— true
//
router.get('/', async (req, res: Response) => {
  const {
    q,
    category,
    specialty,
    stateId,
    cityId,
    day,
    period,
    availableNow,
  } = req.query as Record<string, string>

  const catWhere = categoryWhere(category)
  if (catWhere === null) {
    return res.status(400).json({ message: 'الفئة غير صالحة' })
  }

  const searchTerm = q?.trim()

  // ══════════════════════════════════════
  // ١. البحث في الأطباء (إذا توفر نص بحث أو تخصص)
  // ══════════════════════════════════════
  const doctorsPromise = (searchTerm || specialty)
    ? prisma.doctor.findMany({
        where: {
          ...(searchTerm && { name: { contains: searchTerm, mode: 'insensitive' } }),
          ...(specialty  && { specialty: specialty as MedicalSpecialty }),
          clinicDoctors: {
            some: {
              clinic: {
                listing: {
                  status: ListingStatus.APPROVED,
                  ...(catWhere && { category: catWhere }),
                  ...(stateId && { stateId }),
                  ...(cityId  && { cityId }),
                },
              },
            },
          },
        },
        include: {
          clinicDoctors: {
            include: {
              clinic: {
                include: {
                  listing: {
                    select: {
                      id: true, name: true, logoUrl: true,
                      category: true,
                      state: { select: { nameAr: true } },
                      city:  { select: { nameAr: true } },
                    },
                  },
                },
              },
            },
          },
        },
        take: 10,
      })
    : Promise.resolve([])

  // ══════════════════════════════════════
  // ٢. البحث في المراكز والصيدليات
  // ══════════════════════════════════════
  const listingsPromise = prisma.listing.findMany({
    where: {
      status: ListingStatus.APPROVED,
      ...(searchTerm && { name: { contains: searchTerm, mode: 'insensitive' } }),
      ...(catWhere && { category: catWhere }),
      ...(stateId    && { stateId }),
      ...(cityId     && { cityId }),
      // فلتر التخصص: يُظهر فقط المراكز التي تحتوي على عيادة بهذا التخصص
      ...(specialty  && {
        clinics: { some: { specialty: specialty as MedicalSpecialty } },
      }),
    },
    include: {
      state: { select: { nameAr: true } },
      city:  { select: { nameAr: true } },
      clinics: {
        where: specialty ? { specialty: specialty as MedicalSpecialty } : undefined,
        include: {
          clinicDoctors: {
            include: {
              doctor: { select: { id: true, name: true } },
            },
          },
        },
      },
      promotions: {
        where: { isActive: true },
        select: { id: true, title: true, type: true },
        take: 1,
      },
    },
    take: 20,
  })

  const [rawDoctors, rawListings] = await Promise.all([doctorsPromise, listingsPromise])

  // ══════════════════════════════════════
  // ٣. تطبيق فلاتر الوقت بعد الجلب
  // ══════════════════════════════════════
  const filterByTime = <T extends { schedule: unknown }>(items: T[]) =>
    items.filter(item => {
      const s = item.schedule as Schedule | null
      if (!s) return !availableNow && !day && !period
      if (availableNow === 'true' && !isAvailableNow(s)) return false
      if (day && !isAvailableOnDay(s, day)) return false
      if ((period === 'morning' || period === 'evening') && !isAvailableAtPeriod(s, period)) return false
      return true
    })

  // معالجة الأطباء
  const doctors = rawDoctors
    .map(doctor => {
      const filteredCds = filterByTime(
        doctor.clinicDoctors.map(cd => ({ ...cd, schedule: cd.schedule }))
      )
      return {
        _resultType: 'doctor' as const,
        ...doctor,
        clinicDoctors: filteredCds.map(cd => ({
          ...cd,
          isAvailableNow: isAvailableNow(cd.schedule as Schedule | null),
        })),
      }
    })
    .filter(d => d.clinicDoctors.length > 0)

  // معالجة المراكز
  const listings = rawListings
    .map(listing => {
      const clinics = listing.clinics.map(clinic => {
        const filteredCds = filterByTime(
          clinic.clinicDoctors.map(cd => ({ ...cd, schedule: cd.schedule }))
        )
        const schedules = filteredCds.map(cd => cd.schedule as Schedule | null)
        return {
          ...clinic,
          clinicDoctors: filteredCds,
          isAvailableNow: schedules.some(s => isAvailableNow(s)),
        }
      }).filter(c => !specialty || c.clinicDoctors.length > 0 || !day && !availableNow && !period)

      const listingSchedules = listing.clinics.flatMap(c =>
        c.clinicDoctors.map(cd => cd.schedule as Schedule | null)
      )

      return {
        _resultType: 'listing' as const,
        ...listing,
        clinics,
        isAvailableNow: listingSchedules.some(s => isAvailableNow(s)),
        clinicsCount: listing.clinics.length,
        doctorsCount: listing.clinics.reduce((sum, c) => sum + c.clinicDoctors.length, 0),
      }
    })
    .filter(l => {
      if ((availableNow === 'true' || day || period) && specialty) {
        return l.clinics.some(c => c.isAvailableNow || !availableNow)
      }
      if (availableNow === 'true' && l.clinics.length > 0) {
        return l.isAvailableNow
      }
      return true
    })

  // ══════════════════════════════════════
  // ٤. الاستجابة
  // ══════════════════════════════════════
  res.json({
    query: { q, category, specialty, stateId, cityId, day, period, availableNow },
    results: {
      doctors,
      listings,
      total: doctors.length + listings.length,
    },
  })
})

// ── GET /search/states — الولايات (للفلاتر)
router.get('/states', async (_req, res: Response) => {
  const states = await prisma.state.findMany({
    orderBy: { nameAr: 'asc' },
    include: { _count: { select: { listings: true } } },
  })
  res.json(states)
})

// ── GET /search/cities/:stateId — مدن ولاية معينة
router.get('/cities/:stateId', async (req, res: Response) => {
  const cities = await prisma.city.findMany({
    where: { stateId: req.params.stateId },
    orderBy: { nameAr: 'asc' },
  })
  res.json(cities)
})

export default router
