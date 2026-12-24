// server.mjs — خادم الإنتاج لواجهة عافية
// يخدم ملفات الواجهة المبنية، ويضيف للمسارات العامة عناوين وأوصافاً وبيانات منظمة
// خاصة بكل صفحة، ويعيد 404 الحقيقي للمنشآت غير الموجودة، ويولّد robots.txt و sitemap.xml.
import http from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(__dirname, 'dist')
const PORT = Number(process.env.PORT) || 4173
const SITE = (process.env.SITE_URL || 'https://afyh.io').replace(/\/$/, '')
const SITE_HOST = new URL(SITE).host
const API = (process.env.VITE_API_URL || process.env.API_URL || '').replace(/\/$/, '')
const SITEMAP_TTL_MS = 60 * 60 * 1000

const TEMPLATE = await readFile(path.join(DIST, 'index.html'), 'utf8')

// الصفحات العامة. index: false يعني noindex، وهي صفحات خاصة بالمستخدم أو نتائج بحث متغيرة.
const PUBLIC_ROUTES = {
  '/': {
    title: 'عافية — الدليل الصحي السوداني',
    description: 'دليل المراكز الصحية والمستشفيات والصيدليات والأطباء في السودان، حسب الولاية والمدينة والتخصص.',
    index: true,
  },
  '/health-centers': {
    title: 'المراكز الصحية — عافية',
    description: 'دليل المراكز الصحية في السودان حسب الولاية والمدينة.',
    index: true,
  },
  '/pharmacies': {
    title: 'الصيدليات — عافية',
    description: 'دليل الصيدليات في السودان حسب الولاية والمدينة.',
    index: true,
  },
  '/clinics': {
    title: 'العيادات حسب التخصص — عافية',
    description: 'ابحث عن العيادات والأطباء حسب التخصص الطبي في السودان.',
    index: true,
  },
  '/search': { title: 'نتائج البحث — عافية', description: 'نتائج البحث في دليل عافية.', index: false },
  '/auth': { title: 'تسجيل الدخول — عافية', description: 'تسجيل الدخول إلى عافية.', index: false },
  '/submit': { title: 'إضافة مكان — عافية', description: 'أضف مركزاً صحياً أو صيدلية إلى دليل عافية.', index: false },
  '/my-submissions': { title: 'إضافاتي — عافية', description: 'إضافاتك في دليل عافية.', index: false },
}

const CATEGORY_AR = { HEALTH_CENTER: 'مركز صحي', HOSPITAL: 'مستشفى', PHARMACY: 'صيدلية' }
const SCHEMA_TYPE = { HEALTH_CENTER: 'MedicalClinic', HOSPITAL: 'Hospital', PHARMACY: 'Pharmacy' }
const DAY_EN = {
  'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday',
  'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday',
}
const MIME = {
  '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.map': 'application/json',
  '.webmanifest': 'application/manifest+json', '.html': 'text/html; charset=utf-8',
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
function slugify(name) {
  return String(name ?? '').normalize('NFKC').trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}\p{M}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .replace(/-$/, '')
}
const listingPathFor = (l) => {
  const s = slugify(l.name)
  return `/listing/${encodeURIComponent(l.id)}${s ? '-' + encodeURIComponent(s) : ''}`
}
const safeDecode = (v) => { try { return decodeURIComponent(v) } catch { return v } }
const clip = (s, n = 160) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

async function fetchJson(url) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 8000)
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json' } })
    if (r.status === 404) return { notFound: true }
    if (!r.ok) throw new Error(`API HTTP ${r.status}`)
    return { data: await r.json() }
  } finally {
    clearTimeout(timer)
  }
}

// يضع العنوان والوصف والروابط ووسوم الاجتماعية والبيانات المنظمة في <head>
function renderPage({ status = 200, title, description, canonical, index, image, type = 'website', jsonLd, body }) {
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${index ? 'index,follow' : 'noindex,follow'}" />`,
    canonical && `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:site_name" content="عافية" />`,
    `<meta property="og:locale" content="ar_SD" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    canonical && `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:image" content="${esc(image || `${SITE}/og-image.png`)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${esc(image || `${SITE}/og-image.png`)}" />`,
    jsonLd && `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ')

  const html = TEMPLATE
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*\/>/, '')
    .replace('</head>', `    ${tags}\n  </head>`)
  // محتوى أساسي تقرؤه محركات البحث قبل تشغيل JavaScript، ثم يستبدله React
  const full = body
    ? html.replace('<div id="root"></div>', () => `<div id="root"><main style="max-width:48rem;margin:auto;padding:1rem">${body}</main></div>`)
    : html
  return { status, html: full }
}

const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`

async function listBody(pathname, heading, n) {
  const category = pathname === '/pharmacies' ? 'PHARMACY' : 'HEALTH'
  try {
    const res = await fetchJson(`${API}/api/v1/listings?category=${category}&page=${n}&limit=24`)
    const items = (res.data?.data ?? []).map((l) => `<li>${link(listingPathFor(l), l.name)}</li>`).join('')
    const pages = res.data?.pagination?.pages ?? 1
    const nav = [
      n > 1 && link(n === 2 ? pathname : `${pathname}?page=${n - 1}`, 'السابق'),
      n < pages && link(`${pathname}?page=${n + 1}`, 'التالي'),
    ].filter(Boolean).join(' | ')
    return `<h1>${esc(heading)}</h1><ul>${items}</ul><nav>${nav}</nav>`
  } catch {
    return undefined
  }
}

function listingJsonLd(l, canonical) {
  const data = {
    '@context': 'https://schema.org',
    '@type': SCHEMA_TYPE[l.category] || 'MedicalBusiness',
    name: l.name,
    url: canonical,
    address: {
      '@type': 'PostalAddress',
      ...(l.address && { streetAddress: l.address }),
      ...(l.city?.nameEn && { addressLocality: l.city.nameEn }),
      ...(l.state?.nameEn && { addressRegion: l.state.nameEn }),
      addressCountry: 'SD',
    },
  }
  if (l.phone) data.telephone = l.phone
  if (l.logoUrl) data.image = l.logoUrl
  if (typeof l.lat === 'number' && typeof l.lng === 'number') {
    data.geo = { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng }
  }
  const hours = []
  const days = Array.isArray(l.schedule?.days) ? l.schedule.days : []
  for (const d of days) {
    const dayOfWeek = DAY_EN[d]
    if (dayOfWeek && l.schedule.timeFrom && l.schedule.timeTo) {
      hours.push({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek,
        opens: l.schedule.timeFrom,
        closes: l.schedule.timeTo,
      })
    }
  }
  if (hours.length) data.openingHoursSpecification = hours
  return data
}

async function renderListing(param, pathname) {
  const id = param.split('-')[0]
  if (!/^[A-Za-z0-9]{1,64}$/.test(id)) return renderNotFound()
  let res
  try {
    res = await fetchJson(`${API}/api/v1/listings/${encodeURIComponent(id)}`)
  } catch {
    // خطأ مؤقت في الـAPI: لا نُرجع 404 حتى لا تُحذف الصفحة من الفهرس بسبب عطل عابر
    return renderPage({
      status: 503,
      title: 'دليل المنشآت الصحية — عافية',
      description: 'دليل المراكز الصحية والصيدليات في السودان على عافية.',
      index: false,
    })
  }
  if (res.notFound) {
    return renderPage({
      status: 404,
      title: 'المكان غير موجود — عافية',
      description: 'المكان الذي تبحث عنه غير موجود في دليل عافية.',
      index: false,
    })
  }
  const l = res.data
  const canonicalPath = listingPathFor(l)
  // الرابط غير المطابق (بلا اسم أو باسم قديم) يُحوَّل بـ301 إلى الرابط الرسمي
  if (safeDecode(pathname) !== safeDecode(canonicalPath)) return { redirect: canonicalPath }

  const canonical = `${SITE}${canonicalPath}`
  const place = l.city?.nameAr || l.state?.nameAr || 'السودان'
  const kind = CATEGORY_AR[l.category] || 'منشأة صحية'
  const title = `${l.name} — ${kind} في ${place} — عافية`
  const extra = [l.address, l.phone && `هاتف: ${l.phone}`].filter(Boolean).join('، ')
  const description = clip(`${l.name}: ${kind} في ${place}.${extra ? ' ' + extra + '.' : ''}`)
  return renderPage({
    title,
    description,
    canonical,
    index: true,
    image: l.logoUrl || undefined,
    jsonLd: listingJsonLd(l, canonical),
    body: [
      `<h1>${esc(l.name)}</h1>`,
      `<p>${esc(`${kind} في ${place}`)}</p>`,
      l.address && `<p>${esc(l.address)}</p>`,
      l.phone && `<p>${esc(`هاتف: ${l.phone}`)}</p>`,
      `<nav>${link('/health-centers', 'المراكز الصحية')} | ${link('/pharmacies', 'الصيدليات')}</nav>`,
    ].filter(Boolean).join(''),
  })
}

function renderNotFound() {
  return renderPage({
    status: 404,
    title: 'الصفحة غير موجودة — عافية',
    description: 'الصفحة التي تبحث عنها غير موجودة في عافية.',
    index: false,
  })
}

let sitemapCache = { at: 0, xml: '' }

async function buildSitemap() {
  const urls = []
  for (const [p, meta] of Object.entries(PUBLIC_ROUTES)) {
    if (meta.index) urls.push({ loc: `${SITE}${p === '/' ? '/' : p}` })
  }
  for (let page = 1; page <= 500; page++) {
    const res = await fetchJson(`${API}/api/v1/listings?page=${page}&limit=100`)
    const list = res.data?.data ?? []
    for (const l of list) {
      urls.push({
        loc: `${SITE}${listingPathFor(l)}`,
        lastmod: typeof l.updatedAt === 'string' ? l.updatedAt.slice(0, 10) : undefined,
      })
    }
    const pages = res.data?.pagination?.pages ?? 1
    if (list.length === 0 || page >= pages) break
  }
  const body = urls.map((u) =>
    `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`
  ).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
}

async function getSitemap(res, headOnly) {
  if (!API) return send(res, 503, 'text/plain; charset=utf-8', 'API_URL not configured', headOnly, 'no-store')
  if (Date.now() - sitemapCache.at > SITEMAP_TTL_MS) {
    try {
      sitemapCache = { at: Date.now(), xml: await buildSitemap() }
    } catch (err) {
      console.error('sitemap error:', err.message)
      // لا نُرجع خريطة فارغة عند فشل الـAPI، بل 503 ليعيد المحرك المحاولة لاحقاً
      if (!sitemapCache.xml) return send(res, 503, 'text/plain; charset=utf-8', 'temporarily unavailable', headOnly, 'no-store')
    }
  }
  return send(res, 200, 'application/xml; charset=utf-8', sitemapCache.xml, headOnly, 'public, max-age=3600')
}

// Digital Asset Links لربط التطبيق (TWA على Google Play) بالموقع.
// يُفعَّل بمتغيرات بيئة: TWA_PACKAGE_NAME و TWA_SHA256_FINGERPRINTS (بصمات مفصولة بفواصل).
function assetLinks() {
  const pkg = process.env.TWA_PACKAGE_NAME
  const prints = (process.env.TWA_SHA256_FINGERPRINTS || '').split(',').map((v) => v.trim()).filter(Boolean)
  if (!pkg || prints.length === 0) return null
  return JSON.stringify([{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: pkg, sha256_cert_fingerprints: prints },
  }])
}

const ROBOTS = `User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`

function send(res, status, type, body, headOnly, cache = 'no-cache') {
  res.writeHead(status, { 'content-type': type, 'cache-control': cache, 'x-content-type-options': 'nosniff' })
  res.end(headOnly ? undefined : body)
}

async function serveStatic(pathname, req, res) {
  const file = path.normalize(path.join(DIST, decodeURIComponent(pathname)))
  if (!file.startsWith(DIST + path.sep)) return false
  if (path.basename(file) === 'index.html') return false
  let s
  try { s = await stat(file) } catch { return false }
  if (!s.isFile()) return false
  const type = MIME[path.extname(file)] || 'application/octet-stream'
  // sw.js يجب ألا يُخزَّن طويلاً حتى تصل تحديثات الـService Worker فوراً
  const cache = pathname === '/sw.js' ? 'no-cache'
    : pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'
  res.writeHead(200, { 'content-type': type, 'cache-control': cache, 'content-length': s.size })
  if (req.method === 'HEAD') res.end()
  else createReadStream(file).pipe(res)
  return true
}

const server = http.createServer(async (req, res) => {
  try {
    const host = (req.headers.host || '').split(':')[0]
    // نسخة Railway الافتراضية تُعيد التوجيه للنطاق الرسمي لتجنب المحتوى المكرر
    if (host.endsWith('.up.railway.app')) {
      res.writeHead(301, { location: `${SITE}${req.url}` })
      return res.end()
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return send(res, 405, 'text/plain; charset=utf-8', 'Method Not Allowed', false)
    }
    const headOnly = req.method === 'HEAD'
    const { pathname, searchParams } = new URL(req.url, 'http://localhost')

    if (pathname === '/healthz') return send(res, 200, 'text/plain; charset=utf-8', 'ok', headOnly)
    if (pathname === '/robots.txt') return send(res, 200, 'text/plain; charset=utf-8', ROBOTS, headOnly, 'public, max-age=3600')
    if (pathname === '/sitemap.xml') return getSitemap(res, headOnly)
    if (pathname === '/.well-known/assetlinks.json') {
      const body = assetLinks()
      if (!body) return send(res, 404, 'text/plain; charset=utf-8', 'Not Found', headOnly)
      return send(res, 200, 'application/json; charset=utf-8', body, headOnly, 'public, max-age=3600')
    }

    if (await serveStatic(pathname, req, res)) return

    // توحيد الروابط المنتهية بشرطة
    if (pathname.length > 1 && pathname.endsWith('/')) {
      const clean = pathname.replace(/\/+$/, '')
      if (PUBLIC_ROUTES[clean] || /^\/listing\/[^/]+$/.test(clean)) {
        res.writeHead(301, { location: `${SITE}${clean}${new URL(req.url, 'http://localhost').search}` })
        return res.end()
      }
    }

    let page
    if (PUBLIC_ROUTES[pathname]) {
      const m = PUBLIC_ROUTES[pathname]
      // صفحات الترقيم لها canonical وعنوان خاصان بها
      const n = /^\/(health-centers|pharmacies)$/.test(pathname) ? Number(searchParams.get('page')) : 0
      const paged = Number.isInteger(n) && n > 1
      const canonical = `${SITE}${pathname}${paged ? `?page=${n}` : ''}`
      const title = paged ? `${m.title} — صفحة ${n}` : m.title
      let body
      if (pathname === '/') {
        body = `<h1>${esc(m.title)}</h1><p>${esc(m.description)}</p><nav>${link('/health-centers', 'المراكز الصحية')} | ${link('/pharmacies', 'الصيدليات')} | ${link('/clinics', 'العيادات')}</nav>`
      } else if (/^\/(health-centers|pharmacies)$/.test(pathname)) {
        body = await listBody(pathname, title, paged ? n : 1)
      }
      page = renderPage({ ...m, title, canonical: m.index ? canonical : undefined, body })
    } else if (/^\/listing\/[^/]+\/?$/.test(pathname)) {
      const param = safeDecode(pathname.replace(/^\/listing\//, '').replace(/\/$/, ''))
      page = await renderListing(param, pathname.replace(/\/$/, ''))
      if (page.redirect) {
        res.writeHead(301, { location: `${SITE}${page.redirect}`, 'cache-control': 'public, max-age=3600' })
        return res.end()
      }
    } else {
      page = renderNotFound()
    }
    if (page.status === 503) res.setHeader('retry-after', '120')
    send(res, page.status, 'text/html; charset=utf-8', page.html, headOnly)
  } catch (err) {
    console.error('request error:', err)
    if (!res.headersSent) send(res, 500, 'text/plain; charset=utf-8', 'Internal Server Error', false)
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`عافية web listening on :${PORT} (site=${SITE}, api=${API || 'not set'})`)
})
