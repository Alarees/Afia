// prisma/seed-pharmacies.js
// استيراد أماكن (صيدليات / مستشفيات ...) من ملف JSON إلى جدول listings
//
// الاستخدام:
//   node prisma/seed-pharmacies.js <ملف.json> [APPROVED|PENDING]
//   مثال: node prisma/seed-pharmacies.js data/afia_hospitals_import.json PENDING
//
// الحالة الافتراضية APPROVED (تظهر للزوار فوراً). استخدم PENDING لمراجعتها من لوحة الإدارة أولاً.
// place_id لا يُحفظ في قاعدة البيانات، بل في ملف mapping منفصل: prisma/data/place_ids_map.json

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

const DATA_DIR = path.join(__dirname, 'data');
const MAP_FILE = path.join(DATA_DIR, 'place_ids_map.json');
const DEFAULT_STATE_AR = 'الخرطوم';
const ALLOWED_STATUS = ['APPROVED', 'PENDING'];

const [, , fileArg = 'data/afia_listings_import.json', statusArg = 'APPROVED'] = process.argv;
const IMPORT_FILE = path.isAbsolute(fileArg) ? fileArg : path.join(__dirname, fileArg);
const STATUS = statusArg.toUpperCase();

async function main() {
  if (!ALLOWED_STATUS.includes(STATUS)) {
    throw new Error(`الحالة غير صالحة: ${STATUS}. المسموح: ${ALLOWED_STATUS.join(', ')}`);
  }

  const { items } = JSON.parse(fs.readFileSync(IMPORT_FILE, 'utf8'));
  console.log(`الملف: ${path.basename(IMPORT_FILE)} | الحالة: ${STATUS} | العدد: ${items.length}`);

  // كاش لتحويل اسم الولاية إلى stateId مرة واحدة
  const stateCache = {};
  const getStateId = async (nameAr) => {
    if (!stateCache[nameAr]) {
      const state = await prisma.state.findFirst({ where: { nameAr } });
      if (!state) throw new Error(`لم يتم العثور على ولاية باسم "${nameAr}" في جدول State`);
      stateCache[nameAr] = state.id;
    }
    return stateCache[nameAr];
  };

  // ملف الـ mapping: place_id => listingId (يتحدّث في كل تشغيل)
  const placeMap = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {};

  let created = 0;
  let skipped = 0;

  for (const { data, meta } of items) {
    // منع التكرار: نفس الاسم والإحداثيات => متخطّى
    const existing = await prisma.listing.findFirst({
      where: { name: data.name, lat: data.lat, lng: data.lng },
    });

    if (existing) {
      placeMap[meta.place_id] = { listingId: existing.id, name: data.name };
      skipped++;
      continue;
    }

    const stateId = await getStateId(data.stateNameAr || DEFAULT_STATE_AR);
    const approved = STATUS === 'APPROVED';

    const row = await prisma.listing.create({
      data: {
        name: data.name,
        phone: data.phone ?? null,
        category: data.category,           // PHARMACY | HOSPITAL | HEALTH_CENTER
        address: data.address ?? null,
        // schedule: لا نرسله (null غير مسموح مباشرة في حقل Json)
        lat: data.lat,
        lng: data.lng,
        stateId,
        cityId: null,
        status: STATUS,
        logoUrl: null,
        submittedById: null,
        reviewedById: null,
        reviewNote: approved ? 'استيراد أولي من SerpAPI' : null,
        reviewedAt: approved ? new Date() : null,
      },
    });

    placeMap[meta.place_id] = { listingId: row.id, name: data.name };
    created++;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(MAP_FILE, JSON.stringify(placeMap, null, 2), 'utf8');

  console.log(`تم الإدخال: ${created} | تم التخطي (موجودة): ${skipped} | الإجمالي: ${items.length}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
