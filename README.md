# CINEMAX – سينماكس 🎬

منصة أفلام ومسلسلات عربية (RTL) وإنجليزية، بكود مستقل يشتغل بره أي منصة: واجهة واحدة + سيرفر Node من غير أي مكتبات.

Arabic-first (RTL) / English movies & TV platform as standalone code: single-page frontend + zero-dependency Node server.

## المميزات / Features

- **الرئيسية بصفوف ديناميكية** (الأعلى تقييمًا، أفلام، مسلسلات، أحدث الإضافات) يقدر الأدمن يرتبها ويغيّرها.
- **أفلام ومسلسلات منفصلة**، والمسلسلات بمواسم وحلقات.
- **بحث وفلاتر** بالنوع والتصنيف والسنة والترتيب بالتقييم.
- **صفحات تفاصيل**، قائمة مشاهدة، سجل مشاهدة، وتقييم بالنجوم لكل مستخدم.
- **حسابات وصلاحيات على السيرفر**: أول حساب مسجّل يبقى **Super Admin**، وبعده Admin وEditor وUser — وكل صلاحية متحققة في السيرفر مش في الواجهة بس.
- **لوحة إدارة**: إضافة/تعديل/حذف الأفلام والمسلسلات والمواسم والحلقات والتصنيفات وصفوف الرئيسية، إدارة صلاحيات المستخدمين، إحصائيات، وسجل نشاط.
- **مسودات** مخفية عن الجمهور لحد النشر.
- بوسترات مرسومة بـCSS أو رابط بوستر يضيفه الأدمن.
- باسوردات متخزنة بـ**scrypt** وجلسات بتوكن عشوائي.

## المحتوى التجريبي والروابط / Sample content & links

المنصة بتبدأ بـ9 عناوين **تجريبية موسومة بوضوح** («تجريبي / Sample») و**من غير أي روابط مشاهدة**. روابط المشاهدة المرخّصة بيضيفها الأدمن بنفسه من لوحة الإدارة لكل فيلم أو حلقة. مفيش روابط مقرصنة ولا مشغّل وهمي.

The platform seeds 9 clearly-labelled sample titles with **no watch links**. Licensed watch URLs are added by the admin per movie/episode. No pirated links, no fake player.

## التشغيل / Run

```bash
node server.js        # http://localhost:3000
node test.js          # 34 logic tests
```

على Vercel: ارفع الريبو كما هو — `index.html` بيتنشر ثابت و`api/app.js` بيشتغل serverless function على `/api/app`.

On Vercel, deploy the repo as-is: `index.html` is static and `api/app.js` runs as a serverless function at `/api/app`.

## حدود صريحة / Honest limits

- الحالة بتتخزن في الذاكرة وملف `data.json` محليًا. على Vercel serverless نظام الملفات مؤقت، فالحالة **بتتصفر مع الـcold start** — للإنتاج الدائم وصّل Vercel Blob أو قاعدة بيانات حقيقية (مكان التخزين معزول في `load()/save()` في `api/app.js`).
- دي إعادة بناء مستقلة من نسخة Muse Space الأصلية (كودها مش بيتصدّر)، بنفس الفكرة والمميزات.
- مفيش استرجاع باسورد بالإيميل، ولا رفع ملفات بوستر (رابط أو CSS بس).

State lives in memory + a local `data.json`. On Vercel serverless the filesystem is ephemeral, so state resets on cold start — connect Vercel Blob or a real database for production persistence (storage is isolated in `load()/save()` in `api/app.js`). This is an independent rebuild of the original Muse Space version. No email password reset; posters are CSS or admin-supplied URLs.

## التقنيات / Tech

HTML/CSS/JS (واجهة واحدة، صفر مراجع خارجية) + Node.js من غير مكتبات (`http` + `crypto.scrypt`).

## المؤلف / Author

Kareem Mohamed Fawzy — رخصة MIT، شوف [LICENSE](LICENSE).
