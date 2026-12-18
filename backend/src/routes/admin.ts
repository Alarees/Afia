// src/routes/admin.ts
import { Router, Response } from 'express'
import { prisma } from '../config/database'
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth'
import { ListingStatus, MedicalSpecialty } from '@prisma/client'
import { parsePagination, parseEnum } from '../utils/validate'
import { categoryWhere } from '../utils/categories'

const router = Router()

// كل routes الأدمن تتطلب تسجيل دخول + صلاحية أدمن
router.use(authenticate, requireAdmin)

// ── GET /admin/dashboard — إحصائيات الداشبورد
router.get('/dashboard', async (_req, res: Response) => {
  const [
    totalListings,
    pendingListings,
    approvedListings,
    totalPharmacies,
    activePromotions,
    totalUsers,
    recentPending,
  ] = await Promise.all([
    prisma.listing.count(),
    prisma.listing.count({ where: { status: ListingStatus.PENDING } }),
    prisma.listing.count({ where: { status: ListingStatus.APPROVED } }),
    prisma.listing.count({ where: { category: 'PHARMACY', status: ListingStatus.APPROVED } }),
    prisma.promotion.count({ where: { isActive: true } }),
    prisma.user.count(),
    prisma.listing.findMany({
      where: { status: ListingStatus.PENDING },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        state: { select: { nameAr: true } },
        submittedBy: { select: { name: true, email: true } },
      },
    }),
  ])

  res.json({
    stats: {
      totalListings,
      pendingListings,
      approvedListings,
      totalPharmacies,
      activePromotions,
      totalUsers,
    },
    recentPending,
  })
})

// ── GET /admin/pending — جميع الطلبات المعلّقة
router.get('/pending', async (_req, res: Response) => {
  const listings = await prisma.listing.findMany({
    where: { status: ListingStatus.PENDING },
    orderBy: { createdAt: 'asc' },
    include: {
      state: { select: { nameAr: true } },
      city:  { select: { nameAr: true } },
      submittedBy: { select: { id: true, name: true, email: true, phone: true } },
    },
  })
  res.json(listings)
})

// ── PATCH /admin/listings/:id/approve — قبول طلب
router.patch('/:id/approve', async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({ where: { id: req.params.id } })
  if (!listing) return res.status(404).json({ message: 'المكان غير موجود' })
  if (listing.status !== ListingStatus.PENDING) {
    return res.status(400).json({ message: 'الطلب ليس في حالة معلّقة' })
  }

  const updated = await prisma.listing.update({
    where: { id: req.params.id },
    data: {
      status: ListingStatus.APPROVED,
      reviewedById: req.user!.id,
      reviewedAt: new Date(),
      reviewNote: req.body.note || null,
    },
  })
  res.json({ listing: updated, message: 'تم قبول الطلب ونشره بنجاح' })
})

// ── PATCH /admin/listings/:id/reject — رفض طلب
router.patch('/:id/reject', async (req: AuthRequest, res: Response) => {
  const listing = await prisma.listing.findUnique({ where: { id: req.params.id } })
  if (!listing) return res.status(404).json({ message: 'المكان غير موجود' })

  const updated = await prisma.listing.update({
    where: { id: req.params.id },
    data: {
      status: ListingStatus.REJECTED,
      reviewedById: req.user!.id,
      reviewedAt: new Date(),
      reviewNote: req.body.note || null,
    },
  })
  res.json({ listing: updated, message: 'تم رفض الطلب' })
})

// ── GET /admin/users — قائمة المستخدمين
router.get('/users', async (_req, res: Response) => {
  const users = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, phone: true,
      role: true, createdAt: true,
      _count: { select: { submittedListings: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  res.json(users)
})

// ── GET /admin/listings — كل المراكز بكل الحالات مع فلاتر (المعلّقة/المرفوضة/المعتمدة)
router.get('/listings', async (req, res: Response) => {
  const { category, stateId, status } = req.query as Record<string, string>
  const { page, limit, skip } = parsePagination(req.query)

  const catWhere = categoryWhere(category)
  if (catWhere === null) return res.status(400).json({ message: 'الفئة غير صالحة' })

  const parsedStatus = status ? parseEnum(ListingStatus, status) : undefined
  if (status && !parsedStatus) return res.status(400).json({ message: 'الحالة غير صالحة' })

  const where: object = {
    ...(parsedStatus && { status: parsedStatus }),
    ...(catWhere && { category: catWhere }),
    ...(stateId && { stateId }),
  }

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        state: { select: { nameAr: true } },
        city:  { select: { nameAr: true } },
        promotions: { where: { isActive: true }, select: { id: true, title: true, type: true } },
      },
    }),
    prisma.listing.count({ where }),
  ])

  res.json({
    data: listings,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  })
})

// ── GET /admin/doctors — كل الأطباء (حتى غير المرتبطين بعيادة) مع بحث وتخصص
router.get('/doctors', async (req, res: Response) => {
  const { search, specialty } = req.query as Record<string, string>

  const parsedSpec = specialty ? parseEnum(MedicalSpecialty, specialty) : undefined
  if (specialty && !parsedSpec) return res.status(400).json({ message: 'التخصص غير صالح' })

  const doctors = await prisma.doctor.findMany({
    where: {
      ...(search && { name: { contains: search, mode: 'insensitive' } }),
      ...(parsedSpec && { specialty: parsedSpec }),
    },
    include: {
      clinicDoctors: {
        include: {
          clinic: {
            select: {
              id: true, name: true,
              listing: { select: { id: true, name: true, status: true } },
            },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  })
  res.json(doctors)
})

// ── GET /admin/clinics — كل العيادات (بكل حالات المكان) مجمّعة حسب المكان، بنفس شكل الواجهة
router.get('/clinics', async (req, res: Response) => {
  const { specialty, stateId } = req.query as Record<string, string>

  const parsedSpec = specialty ? parseEnum(MedicalSpecialty, specialty) : undefined
  if (specialty && !parsedSpec) return res.status(400).json({ message: 'التخصص غير صالح' })

  const listings = await prisma.listing.findMany({
    where: {
      category: { in: ['HEALTH_CENTER', 'HOSPITAL'] },
      ...(stateId && { stateId }),
      clinics: { some: { ...(parsedSpec && { specialty: parsedSpec }) } },
    },
    include: {
      state: { select: { nameAr: true } },
      city:  { select: { nameAr: true } },
      clinics: {
        where: { ...(parsedSpec && { specialty: parsedSpec }) },
        include: {
          clinicDoctors: {
            include: { doctor: { select: { id: true, name: true, specialty: true } } },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  })
  res.json(listings)
})

// ── GET /admin/promotions — كل العروض (الموقوفة والمنتهية أيضاً) لإدارتها
router.get('/promotions', async (_req, res: Response) => {
  const promotions = await prisma.promotion.findMany({
    include: {
      listing: {
        select: {
          id: true, name: true, logoUrl: true, category: true, status: true,
          state: { select: { nameAr: true } },
          city:  { select: { nameAr: true } },
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }],
  })
  res.json(promotions)
})

export default router
