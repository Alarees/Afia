// src/routes/clinics.ts
import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { prisma } from '../config/database'
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth'
import { MedicalSpecialty, ListingStatus } from '@prisma/client'
import { isClinicAvailableNow, Schedule } from '../utils/schedule'
import { buildClinicPostDraft, postClinicToFacebook, getFacebookConfig, FacebookError } from '../utils/facebook'

const router = Router()

// ── GET /clinics — جميع العيادات مع فلترة
router.get('/', async (req, res: Response) => {
  const { specialty, stateId, day, period, availableNow } = req.query as Record<string, string>

  const listings = await prisma.listing.findMany({
    where: {
      status: ListingStatus.APPROVED,
      category: { in: ['HEALTH_CENTER', 'HOSPITAL'] },
      ...(stateId && { stateId }),
      clinics: {
        some: {
          ...(specialty && { specialty: specialty as MedicalSpecialty }),
        },
      },
    },
    include: {
      state: { select: { nameAr: true } },
      city:  { select: { nameAr: true } },
      clinics: {
        where: {
          ...(specialty && { specialty: specialty as MedicalSpecialty }),
        },
        include: {
          clinicDoctors: {
            include: {
              doctor: { select: { id: true, name: true, specialty: true } },
            },
          },
        },
      },
    },
  })

  // فلترة "متاح الآن" و "اليوم" و "الوقت" — تُطبَّق بعد الجلب
  let results = listings.map(listing => ({
    ...listing,
    clinics: listing.clinics.map(clinic => {
      const schedules = clinic.clinicDoctors.map(cd => cd.schedule as Schedule | null)
      return {
        ...clinic,
        isAvailableNow: isClinicAvailableNow(schedules),
      }
    }),
  }))

  if (availableNow === 'true') {
    results = results.filter(l => l.clinics.some(c => c.isAvailableNow))
  }

  if (day) {
    results = results.filter(l =>
      l.clinics.some(c =>
        c.clinicDoctors.some(cd => {
          const s = cd.schedule as Schedule | null
          return s?.days?.includes(day)
        })
      )
    )
  }

  if (period === 'morning' || period === 'evening') {
    results = results.filter(l =>
      l.clinics.some(c =>
        c.clinicDoctors.some(cd => {
          const s = cd.schedule as Schedule | null
          if (!s) return false
          const [h] = s.timeFrom.split(':').map(Number)
          return period === 'morning' ? h < 12 : h >= 12
        })
      )
    )
  }

  res.json(results)
})

// ── GET /clinics/specialties — إحصائيات التخصصات
router.get('/specialties', async (_req, res: Response) => {
  const specialties = await prisma.clinic.groupBy({
    by: ['specialty'],
    _count: { specialty: true },
    where: {
      listing: { status: ListingStatus.APPROVED },
    },
    orderBy: { _count: { specialty: 'desc' } },
  })

  res.json(
    specialties.map(s => ({
      specialty: s.specialty,
      count: s._count.specialty,
    }))
  )
})

// ── GET /clinics/:id — تفاصيل عيادة واحدة
router.get('/:id', async (req, res: Response) => {
  const clinic = await prisma.clinic.findUnique({
    where: { id: req.params.id },
    include: {
      listing: {
        select: {
          id: true, name: true, logoUrl: true,
          category: true, status: true,
          state: { select: { nameAr: true } },
          city:  { select: { nameAr: true } },
        },
      },
      clinicDoctors: {
        include: {
          doctor: true,
        },
      },
    },
  })

  if (!clinic) return res.status(404).json({ message: 'العيادة غير موجودة' })
  if (clinic.listing.status !== ListingStatus.APPROVED) {
    return res.status(404).json({ message: 'العيادة غير متاحة' })
  }

  const schedules = clinic.clinicDoctors.map(cd => cd.schedule as Schedule | null)
  res.json({ ...clinic, isAvailableNow: isClinicAvailableNow(schedules) })
})

// ── POST /clinics — إضافة عيادة لمركز (أدمن فقط)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('listingId').notEmpty().withMessage('معرّف المركز مطلوب'),
    body('name').notEmpty().withMessage('اسم العيادة مطلوب'),
    body('specialty')
      .isIn(Object.values(MedicalSpecialty))
      .withMessage('التخصص غير صالح'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { listingId, name, specialty } = req.body

    // التحقق أن المركز موجود ومقبول
    const listing = await prisma.listing.findFirst({
      where: {
        id: listingId,
        status: ListingStatus.APPROVED,
        category: { in: ['HEALTH_CENTER', 'HOSPITAL'] },
      },
    })
    if (!listing) {
      return res.status(404).json({ message: 'المركز غير موجود أو غير مؤهل لإضافة عيادات' })
    }

    const clinic = await prisma.clinic.create({
      data: { listingId, name, specialty: specialty as MedicalSpecialty },
      include: { clinicDoctors: true },
    })

    res.status(201).json({ clinic, message: 'تمت إضافة العيادة بنجاح' })
  }
)

// ── PUT /clinics/:id — تعديل عيادة (أدمن فقط)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const clinic = await prisma.clinic.findUnique({ where: { id: req.params.id } })
    if (!clinic) return res.status(404).json({ message: 'العيادة غير موجودة' })

    const updated = await prisma.clinic.update({
      where: { id: req.params.id },
      data: {
        name: req.body.name ?? clinic.name,
        specialty: req.body.specialty ?? clinic.specialty,
      },
    })
    res.json(updated)
  }
)

// ── DELETE /clinics/:id — حذف عيادة (أدمن فقط)
router.delete('/:id', authenticate, requireAdmin, async (req, res: Response) => {
  await prisma.clinic.delete({ where: { id: req.params.id } })
  res.json({ message: 'تم حذف العيادة بنجاح' })
})

// ── POST /clinics/:id/doctors — ربط طبيب بعيادة مع مواعيده
router.post(
  '/:id/doctors',
  authenticate,
  requireAdmin,
  [
    body('doctorId').notEmpty().withMessage('معرّف الطبيب مطلوب'),
    body('schedule').optional().isObject().withMessage('المواعيد يجب أن تكون كائن JSON'),
    body('schedule.days').optional().isArray().withMessage('الأيام يجب أن تكون مصفوفة'),
    body('schedule.timeFrom').optional().matches(/^\d{2}:\d{2}$/).withMessage('وقت البدء غير صالح'),
    body('schedule.timeTo').optional().matches(/^\d{2}:\d{2}$/).withMessage('وقت الانتهاء غير صالح'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { doctorId, schedule } = req.body

    const existing = await prisma.clinicDoctor.findUnique({
      where: { clinicId_doctorId: { clinicId: req.params.id, doctorId } },
    })
    if (existing) {
      return res.status(400).json({ message: 'الطبيب مرتبط بهذه العيادة مسبقاً' })
    }

    const clinicDoctor = await prisma.clinicDoctor.create({
      data: { clinicId: req.params.id, doctorId, schedule: schedule ?? undefined },
      include: { doctor: true },
    })
    res.status(201).json({ clinicDoctor, message: 'تم ربط الطبيب بالعيادة بنجاح' })
  }
)

// ── PUT /clinics/:id/doctors/:doctorId — تحديث مواعيد طبيب في عيادة
router.put(
  '/:id/doctors/:doctorId',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const updated = await prisma.clinicDoctor.update({
      where: {
        clinicId_doctorId: {
          clinicId: req.params.id,
          doctorId: req.params.doctorId,
        },
      },
      data: { schedule: req.body.schedule },
    })
    res.json({ clinicDoctor: updated, message: 'تم تحديث المواعيد بنجاح' })
  }
)

// ── DELETE /clinics/:id/doctors/:doctorId — إزالة طبيب من عيادة
router.delete(
  '/:id/doctors/:doctorId',
  authenticate,
  requireAdmin,
  async (req, res: Response) => {
    await prisma.clinicDoctor.delete({
      where: {
        clinicId_doctorId: {
          clinicId: req.params.id,
          doctorId: req.params.doctorId,
        },
      },
    })
    res.json({ message: 'تم إزالة الطبيب من العيادة' })
  }
)

// ── GET /clinics/:id/facebook/draft — معاينة منشور فيسبوك (أدمن فقط)
router.get('/:id/facebook/draft', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  const draft = await buildClinicPostDraft(req.params.id)
  if (!draft) return res.status(404).json({ message: 'العيادة غير موجودة' })

  const clinic = await prisma.clinic.findUnique({
    where: { id: req.params.id },
    select: { fbPostId: true, fbPostedAt: true },
  })

  res.json({
    ...draft,
    fbConfigured: !!getFacebookConfig(),
    alreadyPosted: !!clinic?.fbPostId,
    fbPostId: clinic?.fbPostId ?? null,
    fbPostedAt: clinic?.fbPostedAt ?? null,
  })
})

// ── POST /clinics/:id/facebook — نشر المنشور بعد التحرير (أدمن فقط)
router.post(
  '/:id/facebook',
  authenticate,
  requireAdmin,
  [
    body('message')
      .isString().withMessage('نص المنشور مطلوب')
      .bail()
      .trim()
      .notEmpty().withMessage('نص المنشور فارغ')
      .isLength({ max: 5000 }).withMessage('نص المنشور طويل جداً'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    try {
      const { postId, postedAt } = await postClinicToFacebook(req.params.id, req.body.message)
      res.status(201).json({ postId, postedAt, message: 'تم نشر المنشور على فيسبوك' })
    } catch (err) {
      if (err instanceof FacebookError) {
        return res.status(err.status).json({ message: err.message })
      }
      throw err
    }
  }
)

export default router
