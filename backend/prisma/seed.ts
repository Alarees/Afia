// prisma/seed.ts
import { randomBytes } from 'crypto'
import {
  PrismaClient,
  UserRole,
  ListingCategory,
  ListingStatus,
  PromotionType,
  MedicalSpecialty,
} from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const STATES = [
  { nameAr: 'الخرطوم',      nameEn: 'Khartoum',       cities: ['الخرطوم', 'أم درمان', 'بحري', 'كرري', 'جبل أولياء', 'شرق النيل'] },
  { nameAr: 'الجزيرة',      nameEn: 'Al_Jazirah',     cities: ['ود مدني', 'رفاعة', 'الحصاحيصا', 'المناقل'] },
  { nameAr: 'النيل الأبيض', nameEn: 'White_Nile',     cities: ['كوستي', 'ربك', 'الدويم'] },
  { nameAr: 'النيل الأزرق', nameEn: 'Blue_Nile',      cities: ['الدمازين', 'الروصيرص', 'قيسان'] },
  { nameAr: 'نهر النيل',    nameEn: 'River_Nile',     cities: ['عطبرة', 'شندي', 'بربر', 'الدامر'] },
  { nameAr: 'الشمالية',     nameEn: 'Northern',       cities: ['دنقلا', 'كريمة', 'مروي', 'وادي حلفا'] },
  { nameAr: 'كسلا',         nameEn: 'Kassala',        cities: ['كسلا', 'حلفا الجديدة'] },
  { nameAr: 'القضارف',      nameEn: 'Al_Qadarif',     cities: ['القضارف', 'الفاو'] },
  { nameAr: 'سنار',         nameEn: 'Sennar',         cities: ['سنجة', 'الدندر'] },
  { nameAr: 'البحر الأحمر', nameEn: 'Red_Sea',        cities: ['بورتسودان', 'سواكن', 'طوكر'] },
  { nameAr: 'شمال كردفان',  nameEn: 'North_Kordofan', cities: ['الأبيض', 'بارا', 'الرهد'] },
  { nameAr: 'جنوب كردفان',  nameEn: 'South_Kordofan', cities: ['كادقلي', 'الدلنج'] },
  { nameAr: 'غرب كردفان',   nameEn: 'West_Kordofan',  cities: ['الفولة', 'بابنوسة'] },
  { nameAr: 'شمال دارفور',  nameEn: 'North_Darfur',   cities: ['الفاشر', 'كتم'] },
  { nameAr: 'جنوب دارفور',  nameEn: 'South_Darfur',   cities: ['نيالا', 'كاس'] },
  { nameAr: 'غرب دارفور',   nameEn: 'West_Darfur',    cities: ['الجنينة', 'كلبس'] },
  { nameAr: 'وسط دارفور',   nameEn: 'Central_Darfur', cities: ['زالنجي'] },
  { nameAr: 'شرق دارفور',   nameEn: 'East_Darfur',    cities: ['الضعين'] },
]

async function main() {
  console.log('🌱 بدء إدخال البيانات الأولية لمشروع عافية...\n')

  // كلمة مرور المدير من البيئة، أو تُولَّد عشوائياً وتُطبع مرة واحدة
  const generated = !process.env.ADMIN_PASSWORD
  const adminPassword = process.env.ADMIN_PASSWORD ?? randomBytes(9).toString('base64url')
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@afyh.io'
  const hashed = await bcrypt.hash(adminPassword, 12)
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { name: 'مدير النظام', email: adminEmail, phone: '0912000000', password: hashed, role: UserRole.ADMIN },
  })
  console.log(`✓ الأدمن: ${admin.email}`)

  const stateMap: Record<string, string> = {}
  for (const sd of STATES) {
    const state = await prisma.state.upsert({
      where: { id: sd.nameEn },
      update: {},
      create: { id: sd.nameEn, nameAr: sd.nameAr, nameEn: sd.nameEn },
    })
    stateMap[sd.nameEn] = state.id
    for (const city of sd.cities) {
      const cityId = `${sd.nameEn}_${city.replace(/\s/g, '_')}`
      await prisma.city.upsert({
        where: { id: cityId },
        update: {},
        create: { id: cityId, nameAr: city, nameEn: city, stateId: state.id },
      })
    }
    console.log(`  ✓ ${sd.nameAr}`)
  }

  console.log('\n── الأطباء ──')
  const doctors = await Promise.all([
    prisma.doctor.create({ data: { name: 'د. أحمد محمد علي',     specialty: MedicalSpecialty.DENTISTRY,    phone: '0911111111' } }),
    prisma.doctor.create({ data: { name: 'د. فاطمة عبد الله',    specialty: MedicalSpecialty.DENTISTRY } }),
    prisma.doctor.create({ data: { name: 'د. خالد يوسف إبراهيم', specialty: MedicalSpecialty.CARDIOLOGY,   phone: '0922222222' } }),
    prisma.doctor.create({ data: { name: 'د. سارة عمر حسن',      specialty: MedicalSpecialty.PEDIATRICS,   phone: '0933333333' } }),
    prisma.doctor.create({ data: { name: 'د. عمر الفاضل',        specialty: MedicalSpecialty.INTERNAL } }),
    prisma.doctor.create({ data: { name: 'د. منى عبد الرحمن',    specialty: MedicalSpecialty.OBSTETRICS } }),
    prisma.doctor.create({ data: { name: 'د. حسن علي مصطفى',    specialty: MedicalSpecialty.SURGERY } }),
    prisma.doctor.create({ data: { name: 'د. نورا الصديق',       specialty: MedicalSpecialty.OPHTHALMOLOGY } }),
  ])
  console.log(`✓ ${doctors.length} أطباء`)

  console.log('\n── المراكز ──')
  const kId   = stateMap['Khartoum']
  const khC   = 'Khartoum_الخرطوم'
  const omdC  = 'Khartoum_أم_درمان'
  const bahC  = 'Khartoum_بحري'

  const hospital1 = await prisma.listing.create({
    data: { name: 'مستشفى الخرطوم التخصصي', phone: '0155001234', category: ListingCategory.HOSPITAL,
      address: 'شارع المطار — بري', lat: 15.5007, lng: 32.5599, stateId: kId, cityId: khC,
      status: ListingStatus.APPROVED, submittedById: admin.id, reviewedById: admin.id, reviewedAt: new Date() },
  })
  const center1 = await prisma.listing.create({
    data: { name: 'مركز رؤية الطبي', phone: '0912345678', category: ListingCategory.HEALTH_CENTER,
      address: 'حي الثورة — أم درمان', lat: 15.6445, lng: 32.4777, stateId: kId, cityId: omdC,
      status: ListingStatus.APPROVED, submittedById: admin.id, reviewedById: admin.id, reviewedAt: new Date() },
  })
  await prisma.listing.create({
    data: { name: 'صيدلية الشفاء', phone: '0987654321', category: ListingCategory.PHARMACY,
      address: 'شارع الستين — بحري', lat: 15.6093, lng: 32.5522, stateId: kId, cityId: bahC,
      status: ListingStatus.APPROVED, submittedById: admin.id, reviewedById: admin.id, reviewedAt: new Date() },
  })
  await prisma.listing.create({
    data: { name: 'مستشفى النور الجديد', phone: '0111222333', category: ListingCategory.HOSPITAL,
      address: 'حي الرياض — الخرطوم', lat: 15.5518, lng: 32.5324, stateId: kId, cityId: khC,
      status: ListingStatus.PENDING, submittedById: admin.id },
  })
  console.log('✓ ٤ مراكز')

  console.log('\n── العيادات ──')
  const dc1  = await prisma.clinic.create({ data: { listingId: hospital1.id, name: 'عيادة طب الأسنان',        specialty: MedicalSpecialty.DENTISTRY } })
  const cc1  = await prisma.clinic.create({ data: { listingId: hospital1.id, name: 'عيادة القلب والأوعية',    specialty: MedicalSpecialty.CARDIOLOGY } })
  const pc1  = await prisma.clinic.create({ data: { listingId: hospital1.id, name: 'عيادة طب الأطفال',        specialty: MedicalSpecialty.PEDIATRICS } })
  const sc1  = await prisma.clinic.create({ data: { listingId: hospital1.id, name: 'عيادة الجراحة العامة',    specialty: MedicalSpecialty.SURGERY } })
  const dc2  = await prisma.clinic.create({ data: { listingId: center1.id,   name: 'عيادة الأسنان',           specialty: MedicalSpecialty.DENTISTRY } })
  const ic1  = await prisma.clinic.create({ data: { listingId: center1.id,   name: 'عيادة الباطنية',          specialty: MedicalSpecialty.INTERNAL } })
  const oc1  = await prisma.clinic.create({ data: { listingId: center1.id,   name: 'عيادة النساء والتوليد',   specialty: MedicalSpecialty.OBSTETRICS } })
  console.log('✓ ٧ عيادات')

  console.log('\n── المواعيد ──')
  await prisma.clinicDoctor.createMany({ data: [
    { clinicId: dc1.id,  doctorId: doctors[0].id, schedule: { days: ['السبت','الأحد','الاثنين','الثلاثاء'], timeFrom: '08:00', timeTo: '14:00' } },
    { clinicId: dc1.id,  doctorId: doctors[1].id, schedule: { days: ['الأربعاء','الخميس'],                 timeFrom: '15:00', timeTo: '20:00' } },
    { clinicId: cc1.id,  doctorId: doctors[2].id, schedule: { days: ['الأحد','الثلاثاء','الخميس'],         timeFrom: '10:00', timeTo: '14:00' } },
    { clinicId: pc1.id,  doctorId: doctors[3].id, schedule: { days: ['السبت','الاثنين','الأربعاء'],         timeFrom: '09:00', timeTo: '13:00' } },
    { clinicId: sc1.id,  doctorId: doctors[6].id, schedule: { days: ['الأحد','الثلاثاء','الخميس'],         timeFrom: '08:00', timeTo: '12:00' } },
    { clinicId: dc2.id,  doctorId: doctors[0].id, schedule: { days: ['الأربعاء','الخميس'],                 timeFrom: '16:00', timeTo: '20:00' } },
    { clinicId: ic1.id,  doctorId: doctors[4].id, schedule: { days: ['السبت','الاثنين','الأربعاء'],         timeFrom: '08:00', timeTo: '14:00' } },
    { clinicId: oc1.id,  doctorId: doctors[5].id, schedule: { days: ['الأحد','الثلاثاء'],                   timeFrom: '10:00', timeTo: '15:00' } },
  ]})
  console.log('✓ ٨ مواعيد')

  console.log('\n── العروض ──')
  await prisma.promotion.createMany({ data: [
    { listingId: hospital1.id, title: 'خصم 20% على الكشف العام', description: 'طوال شهر رمضان المبارك',
      type: PromotionType.PAID, isActive: true, startDate: new Date(), endDate: new Date(Date.now() + 30*24*60*60*1000) },
    { listingId: center1.id,   title: 'فحص السكر والضغط مجاناً', description: 'كل يوم جمعة ٨ص—١٢ظ',
      type: PromotionType.FREE, isActive: true },
  ]})
  console.log('✓ عرضان')

  console.log('\n✅ اكتملت البيانات بنجاح!')
  console.log(`الأدمن:        ${adminEmail}`)
  console.log(generated
    ? `كلمة المرور:  ${adminPassword}   (مُولَّدة — احفظها وغيّرها بعد أول دخول)`
    : 'كلمة المرور:  من متغير ADMIN_PASSWORD')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
