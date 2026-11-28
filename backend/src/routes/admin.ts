// src/routes/admin.ts
import { Router, Response } from 'express'
import { prisma } from '../config/database'
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth'
import { ListingStatus } from '@prisma/client'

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

export default router
