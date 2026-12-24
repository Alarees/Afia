// src/routes/listings.ts
import { Router, Response, NextFunction } from 'express'
import { body, query, validationResult } from 'express-validator'
import { prisma } from '../config/database'
import { authenticate, requireAdmin, optionalAuth, AuthRequest } from '../middleware/auth'
import { uploadLogo } from '../middleware/upload'
import { deleteFromR2 } from '../config/r2'
import { ListingCategory, ListingStatus, MedicalSpecialty } from '@prisma/client'
import { isAvailableNow, isAvailableOnDay, Schedule } from '../utils/schedule'
import { parsePagination, parseEnum, safeJsonParse, isValidSchedule } from '../utils/validate'
import { categoryWhere } from '../utils/categories'

const router = Router()

// ── GET /listings — قائمة المراكز المعتمدة مع البحث والفلترة
router.get('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  const {
    search,
    category,
    stateId,
    cityId,
    specialty,
    day,
    availableNow,
  } = req.query as Record<string, string>

  const { page, limit, skip } = parsePagination(req.query)

  const catWhere = categoryWhere(category)
  if (catWhere === null) {
    return res.status(400).json({ message: 'الفئة غير صالحة' })
  }

  if (specialty && !(Object.values(MedicalSpecialty) as string[]).includes(specialty)) {
    return res.status(400).json({ message: 'التخصص غير صالح' })
  }

  const where: object = {
    status: ListingStatus.APPROVED,
    ...(search && {
      name: { contains: search, mode: 'insensitive' },
    }),
    ...(catWhere && { category: catWhere }),
    ...(stateId && { stateId }),
    ...(cityId && { cityId }),
    ...(specialty && { clinics: { some: { specialty: specialty as MedicalSpecialty } } }),
  }

  // فلترا اليوم و"متاح الآن" يعتمدان على جداول JSON، فنحدد المعرّفات المطابقة ثم نرقّمها
  let pageWhere: object = where
  if (day || availableNow === 'true') {
    const candidates = await prisma.listing.findMany({
      where,
      select: {
        id: true,
        schedule: true,
        clinics: {
          where: specialty ? { specialty: specialty as MedicalSpecialty } : undefined,
          select: { clinicDoctors: { select: { schedule: true } } },
        },
      },
    })
    const matches = (s: Schedule | null) =>
      (availableNow !== 'true' || isAvailableNow(s)) && (!day || isAvailableOnDay(s, day))
    const ids = candidates
      .filter((l) => {
        const doctorSchedules = l.clinics.flatMap((c) => c.clinicDoctors.map((cd) => cd.schedule))
        // عند اختيار تخصص نعتمد على مواعيد أطباء ذلك التخصص فقط
        const all = specialty ? doctorSchedules : [l.schedule, ...doctorSchedules]
        return all.some((s) => matches(s as unknown as Schedule | null))
      })
      .map((l) => l.id)
    pageWhere = { id: { in: ids } }
  }

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where: pageWhere,
      skip,
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        state: { select: { nameAr: true } },
        city:  { select: { nameAr: true } },
        promotions: {
          where: { isActive: true },
          select: { id: true, title: true, type: true },
        },
      },
    }),
    prisma.listing.count({ where: pageWhere }),
  ])

  res.json({
    data: listings,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  })
})

// ── GET /listings/featured — العروض المميزة للصفحة الرئيسية
router.get('/featured', async (_req, res: Response) => {
  const promotions = await prisma.promotion.findMany({
    where: {
      isActive: true,
      type: 'PAID',
      listing: { status: ListingStatus.APPROVED },
      OR: [
        { endDate: null },
        { endDate: { gte: new Date() } },
      ],
    },
    include: {
      listing: {
        select: { id: true, name: true, logoUrl: true, category: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 6,
  })
  res.json(promotions)
})

// ── GET /listings/:id — تفاصيل مكان واحد
router.get('/:id', async (req, res: Response) => {
  const listing = await prisma.listing.findFirst({
    where: { id: req.params.id, status: ListingStatus.APPROVED },
    include: {
      state:  { select: { nameAr: true, nameEn: true } },
      city:   { select: { nameAr: true, nameEn: true } },
      promotions: {
        where: { isActive: true, OR: [{ endDate: null }, { endDate: { gte: new Date() } }] },
        orderBy: { type: 'desc' },
      },
      clinics: {
        orderBy: { specialty: 'asc' },
        include: {
          clinicDoctors: {
            include: {
              doctor: {
                select: { id: true, name: true, specialty: true, phone: true },
              },
            },
          },
        },
      },
    },
  })

  if (!listing) return res.status(404).json({ message: 'المكان غير موجود' })

  // حساب isAvailableNow لكل عيادة وطبيب (بتوقيت السودان)
  const checkAvail = (schedule: any): boolean => isAvailableNow(schedule)

  const enriched = {
    ...listing,
    clinicsCount:   listing.clinics.length,
    doctorsCount:   listing.clinics.reduce((s: number, c: any) => s + c.clinicDoctors.length, 0),
    isAvailableNow: listing.clinics.some((c: any) => c.clinicDoctors.some((cd: any) => checkAvail(cd.schedule))),
    clinics: listing.clinics.map((clinic: any) => ({
      ...clinic,
      isAvailableNow: clinic.clinicDoctors.some((cd: any) => checkAvail(cd.schedule)),
      clinicDoctors:  clinic.clinicDoctors.map((cd: any) => ({
        ...cd,
        isAvailableNow: checkAvail(cd.schedule),
      })),
    })),
  }

  res.json(enriched)
})

// ── POST /listings — إضافة مكان جديد (يتطلب تسجيل دخول)
router.post(
  '/',
  authenticate,
  uploadLogo.single('logo'),
  [
    body('name').notEmpty().withMessage('اسم المكان مطلوب'),
    body('phone').matches(/^(09|01)\d{8}$/).withMessage('رقم الهاتف غير صالح'),
    body('category')
      .isIn(['HEALTH_CENTER', 'HOSPITAL', 'PHARMACY'])
      .withMessage('الفئة غير صالحة'),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('خط العرض غير صالح'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('خط الطول غير صالح'),
    body('stateId').notEmpty().withMessage('الولاية مطلوبة'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { name, phone, category, address, lat, lng, stateId, cityId } = req.body

    // ساعات العمل (اختيارية) — تصل كنص JSON ضمن multipart
    let schedule: object | undefined
    if (req.body.schedule) {
      const parsed = safeJsonParse(req.body.schedule)
      if (!isValidSchedule(parsed)) {
        return res.status(400).json({ message: 'صيغة ساعات العمل غير صالحة' })
      }
      schedule = parsed
    }
    const logoUrl = (req.file as Express.Multer.File & { path: string })?.path

    // الأدمن يُضاف مباشرة، غيره يذهب للمراجعة
    const status = req.user!.role === 'ADMIN'
      ? ListingStatus.APPROVED
      : ListingStatus.PENDING

    const listing = await prisma.listing.create({
      data: {
        name,
        phone,
        category: category as ListingCategory,
        address,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        ...(schedule && { schedule }),
        logoUrl,
        stateId,
        cityId,
        status,
        submittedById: req.user!.id,
        ...(status === ListingStatus.APPROVED && {
          reviewedById: req.user!.id,
          reviewedAt: new Date(),
        }),
      },
    })

    const message = status === ListingStatus.APPROVED
      ? 'تمت إضافة المكان بنجاح'
      : 'تم إرسال طلبك وسيُراجَع قريباً'

    res.status(201).json({ listing, message })
  }
)

// ── GET /listings/my/submissions — طلبات المستخدم الحالي
router.get('/my/submissions', authenticate, async (req: AuthRequest, res: Response) => {
  const listings = await prisma.listing.findMany({
    where: { submittedById: req.user!.id },
    orderBy: { createdAt: 'desc' },
    include: {
      state: { select: { nameAr: true } },
      city:  { select: { nameAr: true } },
    },
  })
  res.json(listings)
})

// ── PUT /listings/:id — تعديل مكان (أدمن فقط)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  uploadLogo.single('logo'),
  async (req: AuthRequest, res: Response) => {
    const existing = await prisma.listing.findUnique({ where: { id: req.params.id } })
    if (!existing) return res.status(404).json({ message: 'المكان غير موجود' })

    const logoUrl = (req.file as Express.Multer.File & { path: string })?.path ?? existing.logoUrl
    if (req.file && existing.logoUrl && existing.logoUrl !== logoUrl) {
      deleteFromR2(existing.logoUrl).catch((e) => console.error('R2 delete failed:', e))
    }

    // قائمة بيضاء بالحقول المسموح تعديلها (بدل تمرير req.body كاملاً إلى Prisma)
    const b = req.body
    const data: Record<string, unknown> = { logoUrl }
    for (const k of ['name', 'phone', 'address', 'stateId', 'cityId', 'reviewNote'] as const) {
      if (b[k] !== undefined) data[k] = b[k]
    }
    if (b.category !== undefined) {
      const c = parseEnum(ListingCategory, b.category)
      if (!c) return res.status(400).json({ message: 'الفئة غير صالحة' })
      data.category = c
    }
    if (b.status !== undefined) {
      const st = parseEnum(ListingStatus, b.status)
      if (!st) return res.status(400).json({ message: 'الحالة غير صالحة' })
      data.status = st
    }
    for (const k of ['lat', 'lng'] as const) {
      if (b[k] !== undefined) {
        const n = Number(b[k])
        if (!Number.isFinite(n)) return res.status(400).json({ message: 'إحداثيات غير صالحة' })
        data[k] = n
      }
    }
    if (b.schedule !== undefined) {
      const sch = typeof b.schedule === 'string' ? safeJsonParse(b.schedule) : b.schedule
      if (!isValidSchedule(sch)) return res.status(400).json({ message: 'صيغة ساعات العمل غير صالحة' })
      data.schedule = sch
    }

    const updated = await prisma.listing.update({ where: { id: req.params.id }, data })
    res.json(updated)
  }
)

// ── DELETE /listings/:id — حذف مكان (أدمن فقط)
router.delete('/:id', authenticate, requireAdmin, async (req, res: Response) => {
  await prisma.listing.delete({ where: { id: req.params.id } })
  res.json({ message: 'تم حذف المكان بنجاح' })
})

export default router

// ── PUT /listings/my/:id — تعديل مكان من قِبل المستخدم (صاحب الطلب فقط)
// فحص الملكية يسبق الرفع حتى لا يُخزَّن ملف في R2 لطلب مرفوض
async function requireListingOwner(req: AuthRequest, res: Response, next: NextFunction) {
  const listing = await prisma.listing.findUnique({ where: { id: req.params.id } })
  if (!listing) return res.status(404).json({ message: 'المكان غير موجود' })
  if (listing.submittedById !== req.user!.id && req.user!.role !== 'ADMIN') {
    return res.status(403).json({ message: 'غير مصرح بتعديل هذا المكان' })
  }
  next()
}

router.put(
  '/my/:id',
  authenticate,
  requireListingOwner,
  uploadLogo.single('logo'),
  async (req: AuthRequest, res: Response) => {
    const listing = await prisma.listing.findUnique({ where: { id: req.params.id } })
    if (!listing) return res.status(404).json({ message: 'المكان غير موجود' })

    const logoUrl = (req.file as Express.Multer.File & { path: string })?.path ?? listing.logoUrl
    let schedule: object | undefined
    if (req.body.schedule) {
      const parsed = safeJsonParse(req.body.schedule)
      if (!isValidSchedule(parsed)) {
        return res.status(400).json({ message: 'صيغة ساعات العمل غير صالحة' })
      }
      schedule = parsed
    }

    const updated = await prisma.listing.update({
      where: { id: req.params.id },
      data: {
        name:     req.body.name     ?? listing.name,
        phone:    req.body.phone    ?? listing.phone,
        address:  req.body.address  ?? listing.address,
        stateId:  req.body.stateId  ?? listing.stateId,
        cityId:   req.body.cityId   ?? listing.cityId,
        ...(schedule && { schedule }),
        logoUrl,
        // إعادة للمراجعة إذا عدّل المستخدم العادي
        ...(req.user!.role !== 'ADMIN' && { status: ListingStatus.PENDING }),
      },
      include: {
        state: { select: { nameAr: true } },
        city:  { select: { nameAr: true } },
      },
    })

    res.json({ listing: updated, message: 'تم تحديث البيانات وسيُراجَع الطلب مجدداً' })
  }
)

// ── DELETE /listings/my/:id — حذف مكان من قِبل المستخدم
router.delete('/my/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({ where: { id: req.params.id } })
  if (!listing) return res.status(404).json({ message: 'المكان غير موجود' })

  if (listing.submittedById !== req.user!.id && req.user!.role !== 'ADMIN') {
    return res.status(403).json({ message: 'غير مصرح بحذف هذا المكان' })
  }

  await prisma.listing.delete({ where: { id: req.params.id } })
  res.json({ message: 'تم حذف المكان بنجاح' })
})
