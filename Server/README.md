# TripCraft – Backend

## Requirements
- Node.js
- npm
- PostgreSQL Database Connection

## Installation

1. افتح Terminal داخل فولدر `Server`.
2. نفّذ الأمر:

```bash
npm install
```

3. أنشئ ملف `.env` باستخدام `.env.example`.
4. ضع رابط اتصال قاعدة بيانات Neon الحقيقي في `DATABASE_URL` داخل `.env`.

## Database Setup

تم تجهيز Prisma وربطه بقاعدة بيانات PostgreSQL المشتركة على Neon.

لتطبيق الـMigrations الموجودة:

```bash
npx prisma migrate deploy
```

**مهم:** لا تشغّل أو تنشئ Migrations جديدة إلا بالتنسيق مع مسؤول الـBackend.

## Run the Backend

لتشغيل السيرفر في وضع التطوير:

```bash
npm run dev
```

## Tests

```bash
npm test          # كل الاختبارات (بدون قاعدة بيانات، TZ=UTC)
npm run test:tz   # اختبارات الوقت والتاريخ تحت عدة Time Zones
```

الاختبارات لا تقرأ ملف `.env` ولا تتصل بأي قاعدة بيانات.

## Environment variables

الأساسي هو `DATABASE_URL`. باقي المتغيرات اختيارية وموثقة في `.env.example`
(`CORS_ORIGINS` مهم لو الـFrontend يعمل على بورت غير `5173`).

**Important:** السيرفر يرفض العمل إذا لم يكن الـTime Zone هو UTC، لذلك استخدم
`npm run dev` أو `npm start` (يضبطان `TZ=UTC` تلقائيًا) ولا تشغّل `node src/server.js` مباشرة.

## API conventions (`/api/v1`)

- Success: `{ "success": true, "data": ..., "meta"?: ... }`
- Error: `{ "success": false, "message": "...", "code": "...", "errors": [{ "field": "...", "message": "..." }] }`
- `GET /api/v1/health` (liveness) و `GET /api/v1/health/db` (readiness).
- Endpoints القديمة `/` و `/api/health/db` لم تتغير.

## Important Notes
- لا تنشئ مشروع Backend جديدًا.
- لا تشارك ملف `.env` أو بيانات الاتصال على GitHub.
- لا تعدّل Prisma Schema أو Migrations دون الرجوع لمسؤول الـBackend.