// src/config/r2.ts
// Cloudflare R2 (S3-compatible). الرفع والحذف عبر @aws-sdk/client-s3
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

const accountId = process.env.R2_ACCOUNT_ID
const bucket = process.env.R2_BUCKET_NAME
const publicBase = (process.env.R2_PUBLIC_URL ?? '').replace(/\/$/, '')

export const r2Configured = Boolean(
  accountId && bucket && publicBase &&
  process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY
)

const client = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId ?? 'missing'}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
  },
})

/** يرفع ملفاً ويعيد رابطه العام */
export async function uploadToR2(key: string, body: Buffer, contentType: string): Promise<string> {
  if (!r2Configured) throw new Error('R2 غير مُعدّ: تحقق من متغيرات R2_*')
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  }))
  return `${publicBase}/${key}`
}

/** يحذف ملفاً من الرابط العام (يتجاهل الروابط غير التابعة لنا) */
export async function deleteFromR2(url: string | null | undefined): Promise<void> {
  if (!url || !publicBase || !url.startsWith(publicBase + '/')) return
  const key = url.slice(publicBase.length + 1)
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
}
