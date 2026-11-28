// src/routes/promotions.ts
import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { prisma } from '../config/database'
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth'
import { ListingStatus, PromotionType } from '@prisma/client'

const router = Router()

// ── GET /promotions — العروض النشطة (للصفحة الرئيسية)
router.get('/', async (req, res: Response) => {
  const { type, listingId } = req.query as Record<string, string>

  const promotions = await prisma.promotion.findMany({
    where: {
      isActive: true,
      listing: { status: ListingStatus.APPROVED },
      OR: [{ endDate: null }, { endDate: { gte: new Date() } }],
      ...(type && { type: type as PromotionType }),
      ...(listingId && { listingId }),
    },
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
    orderBy: [
      { type: 'desc' },   // PAID أولاً
      { createdAt: 'desc' },
    ],
  })

  res.json(promotions)
})

// ── GET /promotions/featured — الإعلانات المدفوعة فقط (البانر الرئيسي)
router.get('/featured', async (_req, res: Response) => {
  const promotions = await prisma.promotion.findMany({
    where: {
      isActive: true,
      type: PromotionType.PAID,
      listing: { status: ListingStatus.APPROVED },
      OR: [{ endDate: null }, { endDate: { gte: new Date() } }],
    },
    include: {
      listing: {
        select: {
          id: true, name: true, logoUrl: true, category: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 6,
  })

  res.json(promotions)
})

// ── POST /promotions — إضافة عرض (أدمن فقط)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('listingId').notEmpty().withMessage('معرّف المكان مطلوب'),
    body('title').notEmpty().withMessage('عنوان العرض مطلوب'),
    body('type')
      .isIn(['FREE', 'PAID'])
      .withMessage('نوع العرض غير صالح'),
    body('startDate').optional().isISO8601().withMessage('تاريخ البدء غير صالح'),
    body('endDate').optional().isISO8601().withMessage('تاريخ الانتهاء غير صالح'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { listingId, title, description, imageUrl, type, startDate, endDate } = req.body

    const listing = await prisma.listing.findFirst({
      where: { id: listingId, status: ListingStatus.APPROVED },
    })
    if (!listing) return res.status(404).json({ message: 'المكان غير موجود أو غير مقبول' })

    const promotion = await prisma.promotion.create({
      data: {
        listingId,
        title,
        description:  description  ?? null,
        imageUrl:     imageUrl      ?? null,
        type:         type as PromotionType,
        startDate:    startDate ? new Date(startDate) : null,
        endDate:      endDate   ? new Date(endDate)   : null,
        isActive: true,
      },
      include: {
        listing: { select: { id: true, name: true } },
      },
    })

    res.status(201).json({ promotion, message: 'تمت إضافة العرض بنجاح' })
  }
)

// ── PUT /promotions/:id — تعديل عرض (أدمن فقط)
router.put('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  const promo = await prisma.promotion.findUnique({ where: { id: req.params.id } })
  if (!promo) return res.status(404).json({ message: 'العرض غير موجود' })

  const updated = await prisma.promotion.update({
    where: { id: req.params.id },
    data: {
      title:       req.body.title       ?? promo.title,
      description: req.body.description ?? promo.description,
      imageUrl:    req.body.imageUrl    ?? promo.imageUrl,
      type:        req.body.type        ?? promo.type,
      isActive:    req.body.isActive    ?? promo.isActive,
      startDate:   req.body.startDate   ? new Date(req.body.startDate) : promo.startDate,
      endDate:     req.body.endDate     ? new Date(req.body.endDate)   : promo.endDate,
    },
  })

  res.json({ promotion: updated, message: 'تم تحديث العرض بنجاح' })
})

// ── PATCH /promotions/:id/toggle — تفعيل/إيقاف عرض (أدمن فقط)
router.patch('/:id/toggle', authenticate, requireAdmin, async (req, res: Response) => {
  const promo = await prisma.promotion.findUnique({ where: { id: req.params.id } })
  if (!promo) return res.status(404).json({ message: 'العرض غير موجود' })

  const updated = await prisma.promotion.update({
    where: { id: req.params.id },
    data: { isActive: !promo.isActive },
  })

  const status = updated.isActive ? 'تم تفعيل' : 'تم إيقاف'
  res.json({ promotion: updated, message: `${status} العرض بنجاح` })
})

// ── DELETE /promotions/:id — حذف عرض (أدمن فقط)
router.delete('/:id', authenticate, requireAdmin, async (req, res: Response) => {
  await prisma.promotion.delete({ where: { id: req.params.id } })
  res.json({ message: 'تم حذف العرض بنجاح' })
})

export default router

// ── POST /promotions/free — إضافة عرض مجاني من قِبل المستخدم
router.post(
  '/free',
  authenticate,
  [
    body('listingId').notEmpty().withMessage('معرّف المكان مطلوب'),
    body('title').notEmpty().withMessage('عنوان العرض مطلوب'),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { listingId, title, description, endDate } = req.body

    // التحقق أن المستخدم هو صاحب المكان
    const listing = await prisma.listing.findFirst({
      where: {
        id: listingId,
        status: ListingStatus.APPROVED,
        submittedById: req.user!.id,
      },
    })
    if (!listing) {
      return res.status(403).json({ message: 'يمكنك فقط إضافة عروض لأماكنك المقبولة' })
    }

    const promotion = await prisma.promotion.create({
      data: {
        listingId,
        title,
        description: description ?? null,
        type:        PromotionType.FREE,
        isActive:    true,
        endDate:     endDate ? new Date(endDate) : null,
      },
    })

    res.status(201).json({ promotion, message: 'تمت إضافة العرض بنجاح' })
  }
)
