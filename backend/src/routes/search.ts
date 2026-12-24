// src/routes/search.ts
import { Router, Response } from 'express'
import { prisma } from '../config/database'
import { MedicalSpecialty, ListingStatus, ListingCategory } from '@prisma/client'
import { isAvailableNow, isAvailableOnDay, isAvailableAtPeriod, Schedule } from '../utils/schedule'
import { categoryWhere } from '../utils/categories'
import { parsePagination } from '../utils/validate'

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

  const { page, limit, skip } = parsePagination(req.query, 24)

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
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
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
    // الترقيم يتم بعد فلاتر الوقت، لذلك نجلب كل المطابقات بترتيب ثابت
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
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

      const doctorSchedules = listing.clinics.flatMap(c =>
        c.clinicDoctors.map(cd => cd.schedule as Schedule | null)
      )
      // بدون تخصص نعتمد أيضاً على مواعيد المنشأة نفسها (الصيدليات مثلاً)
      const schedules = specialty
        ? doctorSchedules
        : [listing.schedule as unknown as Schedule | null, ...doctorSchedules]

      return {
        _resultType: 'listing' as const,
        ...listing,
        clinics,
        schedules,
        isAvailableNow: schedules.some(s => isAvailableNow(s)),
        clinicsCount: listing.clinics.length,
        doctorsCount: listing.clinics.reduce((sum, c) => sum + c.clinicDoctors.length, 0),
      }
    })
    .filter(l => {
      if (availableNow !== 'true' && !day && !period) return true
      return filterByTime(l.schedules.map(schedule => ({ schedule }))).length > 0
    })
    .map(({ schedules: _schedules, ...l }) => l)

  // ══════════════════════════════════════
  // ٤. ترقيم موحّد (الأطباء أولاً ثم المنشآت) والاستجابة
  // ══════════════════════════════════════
  const total = doctors.length + listings.length
  const listingsStart = Math.max(0, skip - doctors.length)
  const listingsEnd = Math.max(0, skip + limit - doctors.length)

  res.json({
    query: { q, category, specialty, stateId, cityId, day, period, availableNow },
    results: {
      doctors: doctors.slice(skip, skip + limit),
      listings: listings.slice(listingsStart, listingsEnd),
      total,
    },
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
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
