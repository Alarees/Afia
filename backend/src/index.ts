// src/index.ts
import 'dotenv/config'
import 'express-async-errors'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'

import authRouter       from './routes/auth'
import listingsRouter   from './routes/listings'
import clinicsRouter    from './routes/clinics'
import doctorsRouter    from './routes/doctors'
import promotionsRouter from './routes/promotions'
import searchRouter     from './routes/search'
import adminRouter      from './routes/admin'

// ── التحقق من متغيرات البيئة الأساسية ────
const REQUIRED_ENV = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET']
const missing = REQUIRED_ENV.filter((k) => !process.env[k])
if (missing.length) {
  console.error(`❌ متغيرات بيئة مفقودة: ${missing.join(', ')}`)
  process.exit(1)
}

const app  = express()
const PORT = process.env.PORT || 5000

// خلف proxy (Railway / Render) — مطلوب لعمل rate limit وقراءة IP الحقيقي
app.set('trust proxy', 1)

// ── Middleware ──────────────────────────
app.use(helmet())
app.use(cors({
  origin: [
    process.env.CLIENT_URL || 'http://localhost:5173',
    process.env.ADMIN_URL  || 'http://localhost:5174',
  ],
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Health check ────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'عافية API', timestamp: new Date().toISOString() })
})

// ── Rate limiting ───────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'طلبات كثيرة، حاول لاحقاً' },
})
// تشديد على تسجيل الدخول والتسجيل (منع تخمين كلمات المرور)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'محاولات كثيرة، حاول بعد 15 دقيقة' },
})
app.use('/api/', apiLimiter)
app.use('/api/v1/auth/login',    authLimiter)
app.use('/api/v1/auth/register', authLimiter)

// ── Routes ──────────────────────────────
app.use('/api/v1/auth',       authRouter)
app.use('/api/v1/listings',   listingsRouter)
app.use('/api/v1/clinics',    clinicsRouter)
app.use('/api/v1/doctors',    doctorsRouter)
app.use('/api/v1/promotions', promotionsRouter)
app.use('/api/v1/search',     searchRouter)
app.use('/api/v1/admin',      adminRouter)

// ── 404 ─────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ message: 'المسار غير موجود' })
})

// ── Error handler ────────────────────────
type AppError = Error & { status?: number; statusCode?: number; type?: string; code?: string }

app.use((err: AppError, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // JSON تالف في الطلب
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'صيغة الطلب غير صالحة' })
  }
  // أخطاء رفع الملفات (multer) — الحجم أو النوع
  if (err.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'حجم الملف يتجاوز 2MB' : 'تعذر رفع الملف'
    return res.status(400).json({ message: msg })
  }
  // أخطاء Prisma المعروفة (فحص بالاسم والكود دون الاعتماد على الـ client المولَّد)
  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2025') return res.status(404).json({ message: 'السجل غير موجود' })
    if (err.code === 'P2002') return res.status(409).json({ message: 'القيمة مستخدمة مسبقاً' })
    if (err.code === 'P2003') return res.status(400).json({ message: 'مرجع غير صالح (ولاية/مدينة/مكان غير موجود)' })
  }
  if (err.name === 'PrismaClientValidationError') {
    return res.status(400).json({ message: 'قيمة غير صالحة في الطلب' })
  }
  // أخطاء أنشأناها بحالة 4xx صريحة
  const status = err.status ?? err.statusCode
  if (status && status >= 400 && status < 500) {
    return res.status(status).json({ message: err.message })
  }

  console.error(err.stack)
  res.status(500).json({ message: 'خطأ في السيرفر', error: process.env.NODE_ENV === 'development' ? err.message : undefined })
})

// ── Start ────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════╗
  ║       عافية API — نشط         ║
  ║   http://localhost:${PORT}       ║
  ╚════════════════════════════════╝
  `)
})

export default app
