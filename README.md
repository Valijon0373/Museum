# LAZGI & AVESTO — Full-Stack Web Platform

<<<<<<< HEAD
**LAZGI & AVESTO MUSEUM** — madaniy meros muzeyi, elektron ilmiy jurnal va madaniy turizm / onlayn bron tizimini yagona platformada birlashtiruvchi uch tilli (`uz`, `ru`, `en`), xavfsiz, to‘liq CMS boshqaruviga ega veb-platforma.
=======
**LAZGI & AVESTO** — uch tilli (`uz`, `ru`, `en`), xavfsiz, to‘liq CMS va tahririyat moderatsiyasiga ega elektron ilmiy jurnal veb-platformasi.

---

## 1. Texnologik stek

### Backend (Node.js + PostgreSQL)
- **Runtime & Framework:** Node.js 20+, Express 4, TypeScript (strict mode)
- **Database:** PostgreSQL 15+ (`pg` connection pool, SQL migrations, Row-Level Security / RLS session context)
- **Auth & RBAC:** JWT (Access + Refresh tokens with DB revocation), `bcryptjs`, 3 ta rol (`super_admin`, `journal_editor`, `content_editor`)
- **Validation & Security:** Zod, Helmet, CORS, Express Rate Limit, Audit Logs (`activity_logs`)
- **File Storage:** Bucket-based local storage (`site-media`, `journal-pdfs`, `journal-covers`, `article-submissions`, `user-avatars`), private `article-submissions` bucket HMAC-imzolangan vaqtinchalik yuklab olish havolalari (`signedUrl`) bilan himoyalangan.

### Frontend
- **Framework:** React 18, Vite, TypeScript (strict mode)
- **Styling:** Tailwind CSS (Premium Cultural Heritage dizayn tizimi: to‘q yashil `#14453d`, oltin `#c69c4a`, qumrang `#f2eae0`, fil suyagi `#faf7f2`), Radix UI, Lucide React
- **State & Forms:** TanStack Query, React Router v6, React Hook Form + Zod, Sonner
- **i18n & Analytics:** `i18next` / `react-i18next` (`uz`, `ru`, `en`), `date-fns`, `recharts`

---

## 2. Loyiha tuzilmasi

```text
muziy/
├── .env.example
├── package.json
├── server/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql      # Normalizatsiyalangan PostgreSQL sxema va triggerlar
│   │   ├── 002_rls_and_indexes.sql     # Indekslar va PostgreSQL RLS siyosatlari
│   │   ├── 003_remove_museum.sql       # Mavjud bazalardan muzey jadval/rollarini tozalash
│   │   └── 004_remove_tourism.sql      # Mavjud bazalardan turizm/bron jadval va rollarini tozalash
│   └── src/
│       ├── config/env.ts
│       ├── db/{pool,migrate,seed}.ts
│       ├── middleware/{auth,rateLimit,upload,validate,errorHandler}.ts
│       ├── modules/{auth,storage,journal,admin,seo}/
│       ├── utils/{audit,codes,errors,notifications,signedUrl}.ts
│       └── tests/security.test.ts
└── client/
    ├── public/images/                  # Platforma dizayn rasmlari
    └── src/
        ├── app/{App,router}.tsx
        ├── admin/                      # Dashboard, Journal, Users, Settings, Logs
        ├── components/{common,layout,ui}/
        ├── hooks/{useAuth,useSeo}.tsx
        ├── i18n/locales/{uz,ru,en}/{common,journal,admin}.json
        ├── lib/{api,query-client,utils}.ts
        ├── modules/journal/
        ├── pages/{HomePage,ErrorPages}.tsx
        └── services/adminService.ts
```

---

## 3. Talab qilinadigan versiyalar

- **Node.js:** v20+ (v25 da test qilingan)
- **npm:** v10+
- **PostgreSQL:** v15+ (v18 qo‘llab-quvvatlanadi)

---

## 4. O‘rnatish va ishga tushirish

### 4.1 Environment o‘zgaruvchilarini sozlash

```bash
cp .env.example .env
```

`.env` faylida `DATABASE_URL` hamda `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FILE_SIGNING_SECRET` qiymatlarini o‘zingizning PostgreSQL sozlamalaringizga moslang.

### 4.2 PostgreSQL bazasini yaratish

PostgreSQL ichida yangi baza yarating:

```sql
CREATE DATABASE lazgi_avesto_museum;
```

### 4.3 Kutubxonalarni o‘rnatish

```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 4.4 Migratsiya va boshlang‘ich (demo) ma’lumotlarni yuklash

```bash
npm run db:migrate
npm run db:seed
```

> **Standart Admin hisob (faqat boshlang‘ich sozlash uchun — productionda parolni darhol o‘zgartiring!):**
> - **Email:** `admin@lazgi-avesto.local`
> - **Parol:** `Admin1234!`
>
> Barcha boshlang‘ich namunaviy matnlar bazada `is_demo = true` deb belgilangan va UI da «Namunaviy kontent» belgisi bilan ko‘rsatiladi. Rasmiy ISSN, DOI, manzil, telefon va tarixiy matnlarni Admin Panel orqali kiritish mumkin.

### 4.5 Development rejimida ishga tushirish

```bash
npm run dev
```

- **Frontend:** `http://localhost:5173/uz` (shuningdek `/ru`, `/en`)
- **Admin Panel:** `http://localhost:5173/admin/login`
- **Backend API:** `http://localhost:4000/api/health`
- **SEO:** `http://localhost:4000/sitemap.xml` va `http://localhost:4000/robots.txt`

---

## 5. Build va testlar

```bash
# Backend + Frontend testlari
npm test

# Production build
npm run build

# Backendni production rejimda ishga tushirish
npm start
```

---

## 6. Xavfsizlik va biznes mantiqi kafolatlari

- **Tahririyat moderatsiyasi va maxfiy fayllar:** Maqola yuborilishi bilan ommaga chiqmaydi (`pending -> under_review -> revision_requested -> accepted -> rejected -> published`). Yuklangan qo‘lyozmalar private `article-submissions` katalogida saqlanadi va faqat ruxsatli muharrirlar uchun HMAC-imzolangan vaqtinchalik havola orqali yuklab olinadi.
- **Ikki qatlamli RBAC + PostgreSQL RLS:** Har bir admin endpoint Express `requireAuth` + `requireRoles` middleware hamda PostgreSQL `app.user_roles` RLS siyosatlari orqali himoyalangan.
- **Bildirishnomalar:** Telegram Bot va SMTP arxitekturasi tayyorlangan; konfiguratsiya kiritilmagan holatda ham maqola yuborish jarayonlari uzilishsiz ishlaydi.

---

## 7. Production Deploy yo‘riqnomasi

1. PostgreSQL uchun alohida non-superuser DB roli yarating (`ALTER DEFAULT PRIVILEGES` bilan) — shunda PostgreSQL RLS siyosatlari to‘liq majburiy ishlaydi.
2. `.env` faylida `NODE_ENV=production`, kuchli 64+ belgili JWT/File signing kalitlari, `CLIENT_URL` va `API_BASE_URL` ni o‘rnating.
3. `npm run db:migrate` va `npm run build` buyruqlarini bajaring.
4. `client/dist` statik fayllarini Nginx / CDN orqali xizmat qiling, `/api` va `/uploads` so‘rovlarini Node.js serveriga (`server/dist/index.js`, PM2 yoki systemd orqali) reverse-proxy qiling.
5. HTTPS (Let's Encrypt / TLS) va PostgreSQL kunlik zaxira nusxasini (`pg_dump`) yoqing.
>>>>>>> ca4b77f (refactor: remove museum and tourism modules, clean up architecture)
