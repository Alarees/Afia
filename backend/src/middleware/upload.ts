// src/middleware/upload.ts
// يرفع الشعار إلى Cloudflare R2 بعد التحقق والمعالجة، ويضع الرابط في req.file.path
// (نفس الحقل الذي كانت تضعه Cloudinary، فلا تحتاج المسارات تغييراً)
import multer from 'multer'
import sharp from 'sharp'
import { randomUUID } from 'crypto'
import type { NextFunction, Request, Response } from 'express'
import { uploadToR2 } from '../config/r2'

const MAX_SIDE = 400
const ALLOWED = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp']

const memory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (_, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true)
    const err = new Error('نوع الملف غير مدعوم. الأنواع المقبولة: JPG, PNG, SVG, WebP') as Error & { status: number }
    err.status = 400
    cb(err)
  },
})

/** يعالج الصورة: تصغير حتى 400×400، تحويل SVG إلى PNG (يزيل أي كود نصي داخله) */
async function processImage(file: Express.Multer.File): Promise<{ buffer: Buffer; ext: string; mime: string }> {
  const isSvg = file.mimetype === 'image/svg+xml'
  let pipeline = sharp(file.buffer, { density: 300 }).rotate().resize(MAX_SIDE, MAX_SIDE, {
    fit: 'inside',
    withoutEnlargement: true,
  })

  if (isSvg || file.mimetype === 'image/png') {
    return { buffer: await pipeline.png({ compressionLevel: 9 }).toBuffer(), ext: 'png', mime: 'image/png' }
  }
  if (file.mimetype === 'image/webp') {
    return { buffer: await pipeline.webp({ quality: 85 }).toBuffer(), ext: 'webp', mime: 'image/webp' }
  }
  return { buffer: await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer(), ext: 'jpg', mime: 'image/jpeg' }
}

/** يرفع الملف المعالج إلى R2 */
async function storeLogo(req: Request, _res: Response, next: NextFunction) {
  const file = req.file as Express.Multer.File | undefined
  if (!file) return next()
  try {
    const out = await processImage(file)
    const key = `logos/${Date.now()}-${randomUUID()}.${out.ext}`
    const url = await uploadToR2(key, out.buffer, out.mime)
    ;(req.file as Express.Multer.File & { path: string }).path = url
    next()
  } catch (err) {
    // فشلت المعالجة أو الرفع: أخطاء معالجة الصور تعتبر طلباً غير صالح
    const e = err as Error & { status?: number }
    if (e.status) return next(e)
    const storageError = /R2|S3|Credential|Network|ENOTFOUND|ECONN|timeout/i.test(e.message)
    const out = new Error(storageError ? 'تعذر رفع الصورة إلى التخزين، حاول لاحقاً' : 'تعذر قراءة الصورة، تأكد من أنها صورة صالحة') as Error & { status: number }
    out.status = storageError ? 502 : 400
    next(out)
  }
}

/** واجهة متوافقة مع المسارات الحالية: uploadLogo.single('logo') */
export const uploadLogo = {
  single: (field: string) => [memory.single(field), storeLogo],
}
