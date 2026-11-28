// src/routes/auth.ts
import { Router, Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database'
import { authenticate, AuthRequest } from '../middleware/auth'

const router = Router()

const generateTokens = (id: string, role: string) => ({
  accessToken: jwt.sign({ id, role }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'],
  }),
  refreshToken: jwt.sign({ id }, process.env.JWT_REFRESH_SECRET as string, {
    expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ?? '30d') as jwt.SignOptions['expiresIn'],
  }),
})

// ── POST /auth/register — إنشاء حساب جديد
router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('الاسم مطلوب'),
    body('email').isEmail().withMessage('بريد إلكتروني غير صالح'),
    body('phone').matches(/^(09|01)\d{8}$/).withMessage('رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام'),
    body('password').isLength({ min: 8 }).withMessage('كلمة المرور 8 أحرف على الأقل'),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { name, email, phone, password } = req.body

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return res.status(400).json({ message: 'البريد الإلكتروني مستخدم مسبقاً' })
    }

    const hashed = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: { name, email, phone, password: hashed },
      select: { id: true, name: true, email: true, phone: true, role: true },
    })

    const tokens = generateTokens(user.id, user.role)
    res.status(201).json({ user, ...tokens })
  }
)

// ── POST /auth/login — تسجيل الدخول
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('بريد إلكتروني غير صالح'),
    body('password').notEmpty().withMessage('كلمة المرور مطلوبة'),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { email, password } = req.body
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'بيانات الدخول غير صحيحة' })
    }

    const tokens = generateTokens(user.id, user.role)
    res.json({
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
      ...tokens,
    })
  }
)

// ── POST /auth/refresh — تجديد الـ Access Token
router.post('/refresh', async (req: Request, res: Response) => {
  const { refreshToken } = req.body
  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token مطلوب' })
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as { id: string }
    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) return res.status(401).json({ message: 'المستخدم غير موجود' })

    const tokens = generateTokens(user.id, user.role as string)
    res.json(tokens)
  } catch {
    res.status(401).json({ message: 'Refresh token غير صالح' })
  }
})

// ── GET /auth/me — بيانات المستخدم الحالي
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
  })
  res.json(user)
})

export default router
