// prisma/seed-pharmacies.js
// استيراد صيدليات الخرطوم (SerpAPI) كـ Listing بحالة APPROVED
// place_id لا يُحفظ في قاعدة البيانات، بل في ملف mapping منفصل: prisma/data/place_ids_map.json

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

const DATA_DIR = path.join(__dirname, 'data');
const IMPORT_FILE = path.join(DATA_DIR, 'afia_listings_import.json');
const MAP_FILE = path.join(DATA_DIR, 'place_ids_map.json');

async function main() {
  const { items } = JSON.parse(fs.readFileSync(IMPORT_FILE, 'utf8'));

  // تحويل اسم الولاية إلى stateId
  const state = await prisma.state.findFirst({ where: { nameAr: 'الخرطوم' } });
  if (!state) {
    throw new Error('لم يتم العثور على ولاية باسم "الخرطوم" في جدول State');
  }

  // ملف الـ mapping: place_id => listingId (يتحدّث في كل تشغيل)
  const placeMap = fs.existsSync(MAP_FILE)
    ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'))
    : {};

  let created = 0;
  let skipped = 0;

  for (const { data, meta } of items) {
    // منع التكرار: لو الصيدلية موجودة بنفس الاسم والإحداثيات، نتخطاها
    const existing = await prisma.listing.findFirst({
      where: { name: data.name, lat: data.lat, lng: data.lng },
    });

    if (existing) {
      placeMap[meta.place_id] = { listingId: existing.id, name: data.name };
      skipped++;
      continue;
    }

    const row = await prisma.listing.create({
      data: {
        name: data.name,
        phone: data.phone,
        category: data.category,           // PHARMACY
        address: data.address,
        // schedule: لا نرسله، لأن Json الاختياري في Prisma لا يقبل null مباشرة
        lat: data.lat,
        lng: data.lng,
        stateId: state.id,
        cityId: null,
        status: 'APPROVED',
        logoUrl: null,
        submittedById: null,
        reviewedById: null,
        reviewNote: 'استيراد أولي من SerpAPI',
        reviewedAt: new Date(),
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
