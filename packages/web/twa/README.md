# إصدار تطبيق أندرويد (TWA) لعافية

هذا المجلد يحوي إعداد Bubblewrap فقط. لا يُنشر مع الموقع.

## الخطوات
1. ثبّت المتطلبات: Node.js وJDK 17 و Android SDK (يطلبها Bubblewrap تلقائياً أول مرة).
2. من هذا المجلد: `npx @bubblewrap/cli init --manifest=https://afyh.io/manifest.webmanifest` أو استخدم `twa-manifest.json` الجاهز ثم `npx @bubblewrap/cli build`.
3. أنشئ مفتاح التوقيع عند الطلب واحفظه ونسخته الاحتياطية خارج المستودع. لا يُرفع `.keystore` إلى Git.
4. ارفع ملف `.aab` إلى Google Play Console (اختبار داخلي أولاً).
5. من Play Console: Setup → App signing، انسخ بصمة **SHA-256** لشهادة توقيع التطبيق (App signing key certificate).
6. في Railway (خدمة الواجهة) أضف المتغيرين:
   - `TWA_PACKAGE_NAME=io.afyh.app`
   - `TWA_SHA256_FINGERPRINTS=<البصمة>` (عدة بصمات مفصولة بفواصل، منها بصمة مفتاح الرفع إن أردت الاختبار محلياً)
7. تحقق: `https://afyh.io/.well-known/assetlinks.json` يعيد JSON، ثم اختبره من Digital Asset Links API.

## قبل التقديم للمراجعة
- صفحة سياسة خصوصية على الموقع برابط ثابت.
- لقطات شاشة وأيقونة 512 ووصف بالعربية.
- استمارة Data Safety وتصنيف المحتوى، وتنبيه أن الدليل لا يقدم استشارة طبية.
