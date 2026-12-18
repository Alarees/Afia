// src/utils/facebook.ts
// نشر منشورات العيادات على صفحة فيسبوك عبر Meta Graph API.
// يُستدعى فقط عند ضغط الأدمن على "نشر" — لا نشر تلقائي.

import sharp from 'sharp'
import { prisma } from '../config/database'
import { MedicalSpecialty } from '@prisma/client'

const FB_API = 'https://graph.facebook.com/v21.0' // راجع أحدث إصدار في توثيق Meta
const MAX_MESSAGE_LENGTH = 5000

const SPECIALTY_LABELS: Record<MedicalSpecialty, { label: string; icon: string }> = {
  GENERAL:       { label: 'طب عمومي',            icon: '🩺' },
  INTERNAL:      { label: 'الباطنية',             icon: '🧬' },
  SURGERY:       { label: 'الجراحة العامة',       icon: '🔪' },
  OBSTETRICS:    { label: 'النساء والتوليد',      icon: '🤰' },
  DENTISTRY:     { label: 'طب الأسنان',           icon: '🦷' },
  PEDIATRICS:    { label: 'طب الأطفال',           icon: '👶' },
  ORTHOPEDICS:   { label: 'العظام والمفاصل',      icon: '🦴' },
  CARDIOLOGY:    { label: 'القلب والأوعية',       icon: '❤️' },
  DERMATOLOGY:   { label: 'الجلدية',              icon: '🧴' },
  OPHTHALMOLOGY: { label: 'طب العيون',            icon: '👁️' },
  ENT:           { label: 'الأنف والأذن والحنجرة', icon: '👂' },
  NEUROLOGY:     { label: 'الأعصاب',              icon: '🧠' },
  PSYCHIATRY:    { label: 'الطب النفسي',          icon: '🧘' },
  UROLOGY:       { label: 'المسالك البولية',      icon: '💧' },
  RADIOLOGY:     { label: 'الأشعة',               icon: '☢️' },
  LABORATORY:    { label: 'المختبر والتحاليل',    icon: '🧪' },
  EMERGENCY:     { label: 'الطوارئ',              icon: '🚨' },
}

export interface FacebookConfig {
  pageId: string
  accessToken: string
}

export function getFacebookConfig(): FacebookConfig | null {
  const pageId = process.env.FB_PAGE_ID
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN
  if (!pageId || !accessToken) return null
  return { pageId, accessToken }
}

// "08:00" -> "8:00 ص" / "14:00" -> "2:00 م"
function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const period = h >= 12 ? 'م' : 'ص'
  const h12 = h % 12 || 12
  return `${h12}:${String(m ?? 0).padStart(2, '0')} ${period}`
}

interface ScheduleLike { days?: string[]; timeFrom?: string; timeTo?: string }

function formatSchedule(schedule: unknown): string | null {
  const s = schedule as ScheduleLike | null
  if (!s?.days?.length || !s.timeFrom || !s.timeTo) return null
  return `${s.days.join('، ')} من ${formatTime(s.timeFrom)} إلى ${formatTime(s.timeTo)}`
}

export interface ClinicPostDraft {
  clinicId: string
  listingName: string
  imageUrl: string | null     // شعار المركز (يُرفق كصورة)
  link: string                // رابط صفحة المركز
  message: string             // النص الافتراضي القابل للتحرير
}

/** يبني النص الافتراضي للمنشور من بيانات العيادة والمركز والأطباء ومواعيدهم. */
export async function buildClinicPostDraft(clinicId: string): Promise<ClinicPostDraft | null> {
  const clinic = await prisma.clinic.findUnique({
    where: { id: clinicId },
    include: {
      listing: {
        select: {
          id: true, name: true, logoUrl: true,
          state: { select: { nameAr: true } },
          city:  { select: { nameAr: true } },
        },
      },
      clinicDoctors: {
        include: { doctor: { select: { name: true } } },
      },
    },
  })
  if (!clinic) return null

  const { listing } = clinic
  const spec = SPECIALTY_LABELS[clinic.specialty]
  const site = (process.env.PUBLIC_SITE_URL || 'https://afyh.io').replace(/\/$/, '')
  const link = `${site}/listing/${listing.id}`

  const location = [listing.city?.nameAr, listing.state?.nameAr].filter(Boolean).join('، ')

  const doctors = [...clinic.clinicDoctors].sort((a, b) =>
    a.doctor.name.localeCompare(b.doctor.name, 'ar')
  )
  const doctorLines = doctors.map(cd => {
    const sched = formatSchedule(cd.schedule)
    return sched ? `• ${cd.doctor.name}: ${sched}` : `• ${cd.doctor.name}`
  })

  const message = [
    `🏥 ${listing.name}${location ? ` — ${location}` : ''}`,
    '',
    `يسعدنا أن نعلن عن ${clinic.name} ${spec.icon}`,
    `لتقديم خدمات ${spec.label} لكم، ونحن هنا لنهتم بصحتكم.`,
    '',
    doctorLines.length
      ? `👨‍⚕️ فريقنا من الأطباء ومواعيدهم:\n${doctorLines.join('\n')}`
      : '👨‍⚕️ سنعلن عن الأطباء ومواعيدهم قريباً.',
    '',
    `لا تترددوا في زيارتنا أو الاستفسار. 💚`,
    `🔗 تفاصيل المركز: ${link}`,
    '',
    '#عافية #السودان',
  ].join('\n')

  return {
    clinicId: clinic.id,
    listingName: listing.name,
    imageUrl: listing.logoUrl ?? null,
    link,
    message,
  }
}

/** يحوّل الشعار إلى JPEG (فيسبوك لا يقبل SVG/WebP بشكل موثوق) ويعيد Buffer. */
async function logoToJpeg(logoUrl: string): Promise<Buffer> {
  const res = await fetch(logoUrl)
  if (!res.ok) throw new Error(`تعذّر تحميل الشعار (${res.status})`)
  const input = Buffer.from(await res.arrayBuffer())
  return sharp(input, { density: 300 })
    .flatten({ background: '#ffffff' })
    .resize(1080, 1080, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 88 })
    .toBuffer()
}

async function fbCall(path: string, init: RequestInit): Promise<any> {
  const res = await fetch(`${FB_API}${path}`, init)
  const data = (await res.json().catch(() => ({}))) as any
  if (!res.ok) throw new Error(data?.error?.message ?? `Facebook API error (${res.status})`)
  return data
}

export interface PublishResult { postId: string }

/**
 * ينشر المنشور: صورة الشعار مع النص إن وُجدت، وإلا منشور نصي مع رابط.
 * يُرجع معرّف المنشور من فيسبوك.
 */
export async function publishToFacebook(
  cfg: FacebookConfig,
  opts: { message: string; logoUrl: string | null; link: string }
): Promise<PublishResult> {
  if (opts.logoUrl) {
    const jpeg = await logoToJpeg(opts.logoUrl)
    const form = new FormData()
    form.append('source', new Blob([new Uint8Array(jpeg)], { type: 'image/jpeg' }), 'logo.jpg')
    form.append('message', opts.message)
    form.append('published', 'true')
    form.append('access_token', cfg.accessToken)
    const data = await fbCall(`/${cfg.pageId}/photos`, { method: 'POST', body: form })
    return { postId: (data.post_id ?? data.id) as string }
  }

  const body = new URLSearchParams({
    message: opts.message,
    link: opts.link,
    access_token: cfg.accessToken,
  })
  const data = await fbCall(`/${cfg.pageId}/feed`, { method: 'POST', body })
  return { postId: data.id as string }
}

/**
 * نشر منشور عيادة مع حماية من النشر المكرر:
 * نحجز العيادة بشرط عدم وجود منشور سابق، وإن فشل النشر نفك الحجز.
 */
export async function postClinicToFacebook(
  clinicId: string,
  message: string
): Promise<{ postId: string; postedAt: Date }> {
  const cfg = getFacebookConfig()
  if (!cfg) throw new FacebookError('النشر على فيسبوك غير مُفعّل (FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN)', 503)

  const trimmed = message.trim()
  if (!trimmed) throw new FacebookError('نص المنشور فارغ', 400)
  if (trimmed.length > MAX_MESSAGE_LENGTH) throw new FacebookError('نص المنشور طويل جداً', 400)

  const draft = await buildClinicPostDraft(clinicId)
  if (!draft) throw new FacebookError('العيادة غير موجودة', 404)

  // حجز atomic: لا ينجح إلا إذا لم يكن هناك منشور سابق ولا نشر جارٍ
  const claimed = await prisma.clinic.updateMany({
    where: { id: clinicId, fbPostId: null, fbPostedAt: null },
    data: { fbPostedAt: new Date() },
  })
  if (claimed.count === 0) {
    throw new FacebookError('تم نشر منشور لهذه العيادة مسبقاً', 409)
  }

  try {
    const { postId } = await publishToFacebook(cfg, {
      message: trimmed,
      logoUrl: draft.imageUrl,
      link: draft.link,
    })
    const postedAt = new Date()
    await prisma.clinic.update({
      where: { id: clinicId },
      data: { fbPostId: postId, fbPostedAt: postedAt },
    })
    return { postId, postedAt }
  } catch (err) {
    // فشل النشر: نفك الحجز ليتمكن الأدمن من المحاولة مجدداً
    await prisma.clinic.update({ where: { id: clinicId }, data: { fbPostedAt: null } })
    throw new FacebookError((err as Error).message, 502)
  }
}

export class FacebookError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}
