// روابط المنشآت: /listing/<id>-<اسم-المنشأة>
// المعرّف (cuid) لا يحتوي شرطات، لذلك يكفي أخذ الجزء الأول قبل أول شرطة.
// يجب أن تبقى دالة slugify مطابقة تماماً لنسخة server.mjs.
export function slugify(name: string): string {
  return name
    .normalize('NFKC')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}\p{M}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .replace(/-$/, '')
}

export function listingPath(l: { id: string; name: string }): string {
  const s = slugify(l.name ?? '')
  return `/listing/${l.id}${s ? '-' + s : ''}`
}

export function idFromParam(param: string): string {
  return param.split('-')[0]
}
