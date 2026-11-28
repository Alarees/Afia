// src/middleware/upload.ts
import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import cloudinary from '../config/cloudinary'

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'afia/logos',
    allowed_formats: ['jpg', 'jpeg', 'png', 'svg', 'webp'],
    transformation: [{ width: 400, height: 400, crop: 'limit' }],
  } as object,
})

export const uploadLogo = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (_, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp']
    if (allowed.includes(file.mimetype)) {
      cb(null, true)
    } else {
      const err = new Error('نوع الملف غير مدعوم. الأنواع المقبولة: JPG, PNG, SVG, WebP') as Error & { status: number }
      err.status = 400
      cb(err)
    }
  },
})
