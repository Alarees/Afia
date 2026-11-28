// src/routes/doctors.ts
import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { prisma } from '../config/database'
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth'
import { MedicalSpecialty, ListingStatus } from '@prisma/client'
import { isAvailableNow, Schedule } from '../utils/schedule'

const router = Router()

// ── GET /doctors — قائمة الأطباء مع فلترة
router.get('/', async (req, res: Response) => {
  const { search, specialty, stateId, day, period, availableNow } = req.query as Record<string, string>

  const doctors = await prisma.doctor.findMany({
    where: {
      ...(search && { name: { contains: search, mode: 'insensitive' } }),
      ...(specialty && { specialty: specialty as MedicalSpecialty }),
      clinicDoctors: {
        some: {
          clinic: {
            listing: {
              status: ListingStatus.APPROVED,
              ...(stateId && { stateId }),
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
                  id: true, name: true, logoUrl: true, category: true,
                  state: { select: { nameAr: true } },
                  city:  { select: { nameAr: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  })

  // إضافة حالة "متاح الآن" لكل ربط طبيب-عيادة
  let results = doctors.map(doctor => ({
    ...doctor,
    clinicDoctors: doctor.clinicDoctors.map(cd => ({
      ...cd,
      isAvailableNow: isAvailableNow(cd.schedule as Schedule | null),
    })),
  }))

  if (availableNow === 'true') {
    results = results.filter(d => d.clinicDoctors.some(cd => cd.isAvailableNow))
  }

  if (day) {
    results = results.filter(d =>
      d.clinicDoctors.some(cd => {
        const s = cd.schedule as Schedule | null
        return s?.days?.includes(day)
      })
    )
  }

  if (period === 'morning' || period === 'evening') {
    results = results.filter(d =>
      d.clinicDoctors.some(cd => {
        const s = cd.schedule as Schedule | null
        if (!s) return false
        const [h] = s.timeFrom.split(':').map(Number)
        return period === 'morning' ? h < 12 : h >= 12
      })
    )
  }

  res.json(results)
})

// ── GET /doctors/:id — تفاصيل طبيب واحد مع عياداته
router.get('/:id', async (req, res: Response) => {
  const doctor = await prisma.doctor.findUnique({
    where: { id: req.params.id },
    include: {
      clinicDoctors: {
        include: {
          clinic: {
            include: {
              listing: {
                select: {
                  id: true, name: true, logoUrl: true,
                  category: true, lat: true, lng: true,
                  state: { select: { nameAr: true } },
                  city:  { select: { nameAr: true } },
                },
              },
            },
          },
        },
      },
    },
  })

  if (!doctor) return res.status(404).json({ message: 'الطبيب غير موجود' })

  // إضافة حالة متاح الآن لكل عيادة
  const result = {
    ...doctor,
    clinicDoctors: doctor.clinicDoctors.map(cd => ({
      ...cd,
      isAvailableNow: isAvailableNow(cd.schedule as Schedule | null),
    })),
  }

  res.json(result)
})

// ── POST /doctors — إضافة طبيب جديد (أدمن فقط)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').notEmpty().withMessage('اسم الطبيب مطلوب'),
    body('specialty')
      .isIn(Object.values(MedicalSpecialty))
      .withMessage('التخصص غير صالح'),
    body('phone')
      .optional()
      .matches(/^0\d{9}$/)
      .withMessage('رقم الهاتف غير صالح'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { name, specialty, phone } = req.body

    const doctor = await prisma.doctor.create({
      data: {
        name,
        specialty: specialty as MedicalSpecialty,
        phone: phone ?? null,
      },
    })

    res.status(201).json({ doctor, message: 'تمت إضافة الطبيب بنجاح' })
  }
)

// ── PUT /doctors/:id — تعديل بيانات طبيب (أدمن فقط)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const doctor = await prisma.doctor.findUnique({ where: { id: req.params.id } })
    if (!doctor) return res.status(404).json({ message: 'الطبيب غير موجود' })

    const updated = await prisma.doctor.update({
      where: { id: req.params.id },
      data: {
        name:      req.body.name      ?? doctor.name,
        specialty: req.body.specialty ?? doctor.specialty,
        phone:     req.body.phone     ?? doctor.phone,
      },
    })
    res.json({ doctor: updated, message: 'تم تحديث بيانات الطبيب' })
  }
)

// ── DELETE /doctors/:id — حذف طبيب (أدمن فقط)
router.delete('/:id', authenticate, requireAdmin, async (req, res: Response) => {
  // يُحذف تلقائياً من clinic_doctors بسبب onDelete: Cascade
  await prisma.doctor.delete({ where: { id: req.params.id } })
  res.json({ message: 'تم حذف الطبيب بنجاح' })
})

export default router

// ── POST /doctors/public — إضافة طبيب من قِبل المستخدم (بدون حذف)
router.post(
  '/public',
  authenticate,
  [
    body('name').notEmpty().withMessage('اسم الطبيب مطلوب'),
    body('specialty')
      .isIn(Object.values(MedicalSpecialty))
      .withMessage('التخصص غير صالح'),
    body('phone')
      .optional()
      .matches(/^(09|01)\d{8}$/)
      .withMessage('رقم الهاتف غير صالح'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { name, specialty, phone } = req.body

    const doctor = await prisma.doctor.create({
      data: {
        name,
        specialty: specialty as MedicalSpecialty,
        phone:     phone ?? null,
      },
    })

    res.status(201).json({ doctor, message: 'تمت إضافة الطبيب بنجاح' })
  }
)
