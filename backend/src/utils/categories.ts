// src/utils/categories.ts
// فلتر الفئات: يقبل قيمة واحدة أو قائمة مفصولة بفواصل، ويدعم الاسم المجمّع HEALTH
// (HEALTH = المراكز الصحية + المستشفيات، ويستثني الصيدليات)

import { ListingCategory } from '@prisma/client'

const ALL = Object.values(ListingCategory) as string[]
const GROUPS: Record<string, string[]> = {
  HEALTH: [ListingCategory.HEALTH_CENTER, ListingCategory.HOSPITAL],
}

/**
 * يعيد شرط Prisma للفئة:
 *   undefined  => لا يوجد فلتر
 *   null       => قيمة غير صالحة (يجب الرد بـ 400)
 *   { in: [...] } => الفئات المطلوبة
 */
export function categoryWhere(raw?: string): { in: ListingCategory[] } | undefined | null {
  if (!raw || !raw.trim()) return undefined
  const parts = raw.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
  const expanded = parts.flatMap((p) => GROUPS[p] ?? [p])
  if (expanded.some((p) => !ALL.includes(p))) return null
  return { in: Array.from(new Set(expanded)) as ListingCategory[] }
}
