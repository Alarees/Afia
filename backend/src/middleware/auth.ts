// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database'

export interface AuthRequest extends Request {
  user?: { id: string; role: string }
}

// التحقق من تسجيل الدخول
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'غير مصرح — يرجى تسجيل الدخول' })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string; role: string }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) {
      return res.status(401).json({ message: 'المستخدم غير موجود' })
    }

    req.user = { id: user.id, role: user.role }
    next()
  } catch {
    return res.status(401).json({ message: 'رمز غير صالح أو منتهي الصلاحية' })
  }
}

// التحقق من صلاحية الأدمن
export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'غير مصرح — صلاحيات أدمن مطلوبة' })
  }
  next()
}

// اختياري — يكمل الطلب حتى لو لم يكن مسجلاً
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string; role: string }
      req.user = decoded
    }
  } catch {
    // لا شيء — يكمل بدون مستخدم
  }
  next()
}
