import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

/**
 * Seeds initial demo data and default admin accounts.
 * IMPORTANT: All sample editorial/cultural entries are explicitly marked `is_demo = true`
 * and avoid fabricating official ISSN, DOI, real addresses, phone numbers, or unverified historical claims.
 */
async function seed() {
  console.log('[DB] Seeding LAZGI & AVESTO MUSEUM database...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Default admin users (change passwords immediately in production)
    const defaultPasswordHash = await bcrypt.hash('Admin1234!', 12);

    const users = [
      {
        fullName: 'Super Administrator',
        email: 'admin@lazgi-avesto.local',
        roles: ['super_admin'],
      },
      {
        fullName: 'Museum Curator (Demo)',
        email: 'museum@lazgi-avesto.local',
        roles: ['museum_admin'],
      },
      {
        fullName: 'Journal Editor (Demo)',
        email: 'journal@lazgi-avesto.local',
        roles: ['journal_editor'],
      },
      {
        fullName: 'Tourism Manager (Demo)',
        email: 'tourism@lazgi-avesto.local',
        roles: ['tourism_manager'],
      },
    ];

    let superAdminId: string | null = null;

    for (const u of users) {
      const res = await client.query<{ id: string }>(
        `INSERT INTO profiles (full_name, email, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
         RETURNING id`,
        [u.fullName, u.email, defaultPasswordHash]
      );
      const userId = res.rows[0].id;
      if (u.roles.includes('super_admin')) superAdminId = userId;

      for (const role of u.roles) {
        await client.query(
          `INSERT INTO user_roles (user_id, role)
           VALUES ($1, $2)
           ON CONFLICT (user_id, role) DO NOTHING`,
          [userId, role]
        );
      }
    }

    // 2. Site Settings (Admin-editable, no fabricated official contact details)
    const defaultSettings = {
      homepage_blocks: {
        showHero: true,
        showAbout: true,
        showLazgi: true,
        showAvesto: true,
        showFeaturedArtifacts: true,
        showExhibitions: true,
        showLatestJournal: true,
        showFeaturedTours: true,
        showGallery: true,
      },
      contact: {
        address_uz: '',
        address_ru: '',
        address_en: '',
        phone: '',
        email: '',
        working_hours_uz: '',
        working_hours_ru: '',
        working_hours_en: '',
        social_telegram: '',
        social_instagram: '',
        social_youtube: '',
        social_facebook: '',
      },
      hero: {
        title_uz: 'LAZGI VA AVESTO MUZEYI',
        title_ru: 'МУЗЕЙ ЛАЗГИ И АВЕСТО',
        title_en: 'LAZGI & AVESTO MUSEUM',
        subtitle_uz:
          'Xorazm madaniy merosi, elektron ilmiy jurnal va madaniy turizm yo‘nalishlarini birlashtiruvchi yagona raqamli platforma.',
        subtitle_ru:
          'Единая цифровая платформа, объединяющая культурное наследие Хорезма, электронный научный журнал и культурный туризм.',
        subtitle_en:
          'A unified digital platform uniting Khorezm cultural heritage, an electronic scientific journal, and curated cultural tourism.',
        cover_image: '/images/hero-museum.jpg',
      },
    };

    for (const [key, value] of Object.entries(defaultSettings)) {
      await client.query(
        `INSERT INTO site_settings (key, value, updated_by)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (key) DO NOTHING`,
        [key, JSON.stringify(value), superAdminId]
      );
    }

    // 3. Museum Categories
    const categories = [
      {
        slug: 'lazgi-heritage',
        name_uz: 'Lazgi merosi',
        name_ru: 'Наследие Лазги',
        name_en: 'Lazgi Heritage',
      },
      {
        slug: 'avesto-heritage',
        name_uz: 'Avesto merosi',
        name_ru: 'Наследие Авесты',
        name_en: 'Avesto Heritage',
      },
      {
        slug: 'musical-instruments',
        name_uz: 'Cholg‘u asboblari',
        name_ru: 'Музыкальные инструменты',
        name_en: 'Musical Instruments',
      },
      {
        slug: 'manuscripts-artifacts',
        name_uz: 'Qo‘lyozmalar va asori-atiqalar',
        name_ru: 'Рукописи и артефакты',
        name_en: 'Manuscripts & Artifacts',
      },
    ];

    const categoryIds: Record<string, string> = {};
    for (const c of categories) {
      const r = await client.query<{ id: string }>(
        `INSERT INTO museum_categories (slug, name_uz, name_ru, name_en)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (slug) DO UPDATE SET name_uz = EXCLUDED.name_uz
         RETURNING id`,
        [c.slug, c.name_uz, c.name_ru, c.name_en]
      );
      categoryIds[c.slug] = r.rows[0].id;
    }

    // 4. Museum Pages (Marked as demo so museum curators can replace with verified historical content)
    const museumPages = [
      {
        slug: 'about-museum',
        title_uz: 'Muzey haqida',
        title_ru: 'О музее',
        title_en: 'About the Museum',
        content_uz:
          '[Namunaviy kontent] Lazgi va Avesto muzeyi madaniy meros obyektlarini saqlash, o‘rganish, raqamlashtirish va keng jamoatchilikka taqdim etishga mo‘ljallangan. Rasmiy tarixiy ma’lumotlar, missiya va ish vaqti admin panel orqali tahrirlanadi.',
        content_ru:
          '[Демонстрационный контент] Музей Лазги и Авесто создан для сохранения, изучения, оцифровки и популяризации культурного наследия. Официальные исторические тексты, миссия и часы работы редактируются через панель администратора.',
        content_en:
          '[Sample Content] The Lazgi & Avesto Museum is dedicated to preserving, researching, digitizing, and presenting cultural heritage to the public. Verified historical descriptions, mission statements, and visiting hours can be edited from the Admin Panel.',
        cover_image: '/images/hero-museum.jpg',
      },
      {
        slug: 'management',
        title_uz: 'Boshqaruv',
        title_ru: 'Руководство',
        title_en: 'Management',
        content_uz:
          '[Namunaviy kontent] Ushbu sahifa muzey rahbariyati, bo‘lim boshliqlari va boshqaruv tuzilmasi haqidagi rasmiy ma’lumotlarni joylashtirish uchun mo‘ljallangan. Barcha ma’lumotlarni admin panel orqali kiritish va yangilash mumkin.',
        content_ru:
          '[Демонстрационный контент] Эта страница предназначена для размещения официальной информации о руководстве музея, заведующих отделами и структуре управления. Данные можно редактировать через панель администратора.',
        content_en:
          '[Sample Content] This page is intended for official information about museum leadership, department heads, and governance structure. All details can be added and updated from the Admin Panel.',
        cover_image: '/images/hero-museum.jpg',
      },
      {
        slug: 'lazgi',
        title_uz: 'Lazgi madaniy merosi',
        title_ru: 'Культурное наследие Лазги',
        title_en: 'Lazgi Cultural Heritage',
        content_uz:
          '[Namunaviy kontent] Ushbu sahifa Xorazm Lazgi raqs san’atining tarixi, rivojlanishi, an’anaviy ijro uslublari va madaniy ahamiyatiga bag‘ishlangan. Tasdiqlangan tarixiy ma’lumotlar, ilmiy manbalar va media materiallarni admin paneldan kiritishingiz mumkin.',
        content_ru:
          '[Демонстрационный контент] Страница посвящена истории, развитию, традициям исполнения и культурному значению хорезмского танца Лазги. Проверенные исторические материалы и медиафайлы добавляются через панель администратора.',
        content_en:
          '[Sample Content] This section presents the history, artistic evolution, performance traditions, and cultural significance of Khorezm Lazgi. Curators can replace this placeholder with verified archival texts and media via the Admin Panel.',
        cover_image: '/images/lazgi-heritage.jpg',
      },
      {
        slug: 'avesto',
        title_uz: 'Avesto madaniy merosi',
        title_ru: 'Культурное наследие Авесты',
        title_en: 'Avesto Cultural Heritage',
        content_uz:
          '[Namunaviy kontent] Ushbu bo‘lim Avesto yodgorligining tarixiy-madaniy ahamiyati, o‘rganilish tarixi va tegishli ekspozitsiyalar haqidagi tasdiqlangan materiallarni jamlash uchun mo‘ljallangan.',
        content_ru:
          '[Демонстрационный контент] Раздел предназначен для публикации проверенных материалов об историко-культурном значении Авесты, исследованиях и связанных музейных экспонатах.',
        content_en:
          '[Sample Content] This section gathers verified scholarly materials, archival documents, and related artifacts exploring the historical and cultural heritage of the Avesta.',
        cover_image: '/images/avesto-heritage.jpg',
      },
    ];

    for (const p of museumPages) {
      await client.query(
        `INSERT INTO museum_pages (
          slug, title_uz, title_ru, title_en,
          content_uz, content_ru, content_en,
          cover_image, is_demo, status, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE,'published',$9)
        ON CONFLICT (slug) DO NOTHING`,
        [
          p.slug,
          p.title_uz,
          p.title_ru,
          p.title_en,
          p.content_uz,
          p.content_ru,
          p.content_en,
          p.cover_image,
          superAdminId,
        ]
      );
    }

    // 5. Demo Artifacts
    const artifacts = [
      {
        slug: 'demo-lazgi-ceremonial-costume',
        category: 'lazgi-heritage',
        title_uz: 'An’anaviy Lazgi sahna libosi (Namuna)',
        title_ru: 'Традиционный сценический костюм Лазги (Образец)',
        title_en: 'Traditional Lazgi Performance Attire (Sample)',
        short_uz: 'Xorazm raqs san’atiga xos kashtado‘zlik va ipak bezakli namunaviy eksponat.',
        short_ru: 'Демонстрационный экспонат традиционного хорезмского танцевального костюма.',
        short_en: 'Sample catalog entry showcasing traditional Khorezm embroidered silk attire.',
        desc_uz:
          '[Namunaviy eksponat] Ushbu karta muzey eksponatlari katalogi qanday ishlashini namoyish etadi. Haqiqiy inventar ma’lumotlari va tasdiqlangan davr admin panel orqali kiritiladi.',
        desc_ru:
          '[Демонстрационный экспонат] Карточка показывает структуру каталога экспонатов. Подлинные инвентарные данные вносятся через панель администратора.',
        desc_en:
          '[Sample Artifact] Demonstrates the structured museum catalog detail page. Curators should populate verified provenance, inventory details, and archival photos in the Admin Panel.',
        period: 'Admin panelda belgilanadi',
        origin: 'Xorazm (namuna)',
        material: 'Ipak, kashta (namuna)',
        cover_image: '/images/lazgi-heritage.jpg',
        is_featured: true,
      },
      {
        slug: 'demo-avesto-archival-manuscript',
        category: 'avesto-heritage',
        title_uz: 'Avesto bo‘yicha arxiv qo‘lyozma nusxasi (Namuna)',
        title_ru: 'Архивная рукописная копия по Авесте (Образец)',
        title_en: 'Archival Manuscript Display Related to Avesta (Sample)',
        short_uz: 'Avesto merosini o‘rganishga oid namunaviy ko‘rgazma eksponati.',
        short_ru: 'Демонстрационный экспонат экспозиции, посвящённой наследию Авесты.',
        short_en: 'Sample archival display entry for the Avesto heritage exhibition hall.',
        desc_uz:
          '[Namunaviy eksponat] Avesto merosiga oid tasdiqlangan ilmiy tavsiflar, kelib chiqish manbasi va yuqori aniqlikdagi fotosuratlar admin panel orqali boshqariladi.',
        desc_ru:
          '[Демонстрационный экспонат] Проверенные научные описания, происхождение и фотографии высокого разрешения управляются из панели администратора.',
        desc_en:
          '[Sample Artifact] Verified scholarly descriptions, provenance notes, and high-resolution photographs are managed via the Admin CMS.',
        period: 'Admin panelda belgilanadi',
        origin: 'Markaziy Osiyo (namuna)',
        material: 'Qog‘oz, charm muqova (namuna)',
        cover_image: '/images/avesto-heritage.jpg',
        is_featured: true,
      },
      {
        slug: 'demo-khorezm-doira-instrument',
        category: 'musical-instruments',
        title_uz: 'An’anaviy doira va dutor to‘plami (Namuna)',
        title_ru: 'Набор традиционных инструментов дойра и дутар (Образец)',
        title_en: 'Traditional Doira & Dutar Ensemble (Sample)',
        short_uz: 'Lazgi kuy-ohanglari ijrosida qo‘llaniladigan an’anaviy cholg‘ular namunasi.',
        short_ru: 'Демонстрационный экспонат традиционных музыкальных инструментов.',
        short_en: 'Sample museum entry for traditional musical instruments accompanying Lazgi.',
        desc_uz:
          '[Namunaviy eksponat] Cholg‘u asbobining ustasi, tayyorlangan sanasi va akustik xususiyatlari haqidagi rasmiy ma’lumotlar admin panel orqali kiritiladi.',
        desc_ru:
          '[Демонстрационный экспонат] Официальные сведения о мастере, дате изготовления и характеристиках инструмента добавляются администратором.',
        desc_en:
          '[Sample Artifact] Official details regarding the craftsman, date of creation, and acoustic features can be updated from the Admin CMS.',
        period: 'Admin panelda belgilanadi',
        origin: 'Xorazm (namuna)',
        material: 'Yog‘och, teri, metall (namuna)',
        cover_image: '/images/lazgi-heritage.jpg',
        is_featured: true,
      },
    ];

    for (const a of artifacts) {
      await client.query(
        `INSERT INTO artifacts (
          category_id, slug, title_uz, title_ru, title_en,
          short_description_uz, short_description_ru, short_description_en,
          description_uz, description_ru, description_en,
          historical_period, origin, material, cover_image,
          is_featured, is_demo, status, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,TRUE,'published',$17)
        ON CONFLICT (slug) DO NOTHING`,
        [
          categoryIds[a.category],
          a.slug,
          a.title_uz,
          a.title_ru,
          a.title_en,
          a.short_uz,
          a.short_ru,
          a.short_en,
          a.desc_uz,
          a.desc_ru,
          a.desc_en,
          a.period,
          a.origin,
          a.material,
          a.cover_image,
          a.is_featured,
          superAdminId,
        ]
      );
    }

    // 6. Demo Exhibition
    await client.query(
      `INSERT INTO exhibitions (
        slug, title_uz, title_ru, title_en,
        description_uz, description_ru, description_en,
        start_date, end_date, location, cover_image,
        exhibition_state, status, is_demo, created_by
      ) VALUES (
        'demo-lazgi-avesto-heritage-exhibition',
        'Lazgi va Avesto: Madaniy Meros Ko‘rgazmasi (Namuna)',
        'Лазги и Авесто: Выставка культурного наследия (Образец)',
        'Lazgi & Avesto: Cultural Heritage Exhibition (Sample)',
        '[Namunaviy ko‘rgazma] Rasmiy ko‘rgazmalar jadvali, joylashuvi va galereyasi admin panel orqali boshqariladi.',
        '[Демонстрационная выставка] Официальное расписание, локация и галерея выставок управляются через админ-панель.',
        '[Sample Exhibition] Official exhibition dates, venue details, and media galleries are managed through the Admin CMS.',
        CURRENT_DATE,
        CURRENT_DATE + INTERVAL '90 days',
        'Asosiy ko‘rgazma zali (namuna)',
        '/images/hero-museum.jpg',
        'ongoing',
        'published',
        TRUE,
        $1
      ) ON CONFLICT (slug) DO NOTHING`,
      [superAdminId]
    );

    // 7. Electronic Scientific Journal (ISSN left NULL until entered by admin)
    const journalRes = await client.query<{ id: string }>(
      `SELECT id FROM journals LIMIT 1`
    );
    let journalId: string;
    if (journalRes.rows.length > 0) {
      journalId = journalRes.rows[0].id;
    } else {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO journals (
          title_uz, title_ru, title_en,
          description_uz, description_ru, description_en,
          aims_scope_uz, aims_scope_ru, aims_scope_en,
          author_guidelines_uz, author_guidelines_ru, author_guidelines_en,
          ethics_uz, ethics_ru, ethics_en,
          editorial_board, issn, frequency
        ) VALUES (
          'Lazgi & Avesto Ilmiy Jurnali',
          'Научный журнал «Лазги и Авесто»',
          'Lazgi & Avesto Scientific Journal',
          'Madaniy meros, san’atshunoslik, tarix, arxeologiya va madaniy turizm yo‘nalishlaridagi tadqiqotlar uchun elektron ilmiy nashr.',
          'Электронное научное издание для исследований в области культурного наследия, искусствоведения, истории, археологии и культурного туризма.',
          'An electronic peer-reviewed scientific journal dedicated to cultural heritage, art studies, history, archaeology, and cultural tourism.',
          'Jurnal Xorazm madaniy merosi, Lazgi san’ati, Avesto tadqiqotlari, muzeyshunoslik va barqaror turizm bo‘yicha ilmiy maqolalarni qabul qiladi.',
          'Журнал принимает научные статьи по культурному наследию Хорезма, искусству Лазги, исследованиям Авесты, музееведению и устойчивому туризму.',
          'The journal welcomes original scholarly manuscripts covering Khorezm heritage, Lazgi studies, Avesta scholarship, museology, and sustainable cultural tourism.',
          'Maqolalar o‘zbek, rus yoki ingliz tillarida PDF yoki DOCX formatida, annotatsiya va kalit so‘zlar bilan yuborilishi lozim.',
          'Статьи принимаются на узбекском, русском или английском языках в формате PDF или DOCX с аннотацией и ключевыми словами.',
          'Manuscripts must be submitted in Uzbek, Russian, or English (PDF or DOCX) including title, abstract, keywords, and author affiliation.',
          'Tahririyat xalqaro nashr etikasi, plagiatga qarshi tekshiruv va xolis taqriz tamoyillariga amal qiladi.',
          'Редакция придерживается международных принципов публикационной этики, проверки на плагиат и независимого рецензирования.',
          'The editorial office upholds international publishing ethics, originality screening, and impartial peer review.',
          '[]'::jsonb,
          NULL,
          ''
        ) RETURNING id`
      );
      journalId = inserted.rows[0].id;
    }

    // Demo Issue & Demo Article
    const issueRes = await client.query<{ id: string }>(
      `INSERT INTO journal_issues (
        journal_id, slug, volume, issue_number, publication_year, publication_date,
        title_uz, title_ru, title_en,
        description_uz, description_ru, description_en,
        cover_image, is_demo, status
      ) VALUES (
        $1, 'demo-vol-1-issue-1', '1', '1', EXTRACT(YEAR FROM CURRENT_DATE)::int, CURRENT_DATE,
        '1-jild, 1-son (Namunaviy son)',
        'Том 1, Выпуск 1 (Демонстрационный выпуск)',
        'Volume 1, Issue 1 (Sample Issue)',
        '[Namunaviy son] Jurnal sonining to‘liq PDF fayli va haqiqiy nashr ma’lumotlari admin panel orqali yuklanadi.',
        '[Демонстрационный выпуск] Полный PDF-файл выпуска и официальные данные загружаются через админ-панель.',
        '[Sample Issue] Full issue PDF archives and official publication metadata are uploaded via the Admin CMS.',
        '/images/avesto-heritage.jpg',
        TRUE,
        'published'
      ) ON CONFLICT (slug) DO UPDATE SET title_uz = EXCLUDED.title_uz RETURNING id`,
      [journalId]
    );
    const issueId = issueRes.rows[0].id;

    const authorRes = await client.query<{ id: string }>(
      `SELECT id FROM authors WHERE full_name = 'Tahririyat (Namuna)' LIMIT 1`
    );
    let authorId: string;
    if (authorRes.rows.length > 0) {
      authorId = authorRes.rows[0].id;
    } else {
      const insAuthor = await client.query<{ id: string }>(
        `INSERT INTO authors (full_name, affiliation)
         VALUES ('Tahririyat (Namuna)', 'Lazgi & Avesto Museum Editorial Office')
         RETURNING id`
      );
      authorId = insAuthor.rows[0].id;
    }

    const articleRes = await client.query<{ id: string }>(
      `INSERT INTO articles (
        issue_id, slug,
        title_uz, title_ru, title_en,
        abstract_uz, abstract_ru, abstract_en,
        keywords_uz, keywords_ru, keywords_en,
        language, full_text, doi, start_page, end_page, publication_date,
        is_demo, status
      ) VALUES (
        $1, 'demo-digital-preservation-cultural-heritage',
        'Madaniy merosni raqamli saqlash va muzeyshunoslik yondashuvlari (Namuna)',
        'Цифровое сохранение культурного наследия и подходы музееведения (Образец)',
        'Digital Preservation of Cultural Heritage and Museological Approaches (Sample)',
        '[Namunaviy maqola] Ushbu yozuv elektron ilmiy jurnal maqola sahifasi, metama’lumotlar va iqtibos bloklarini namoyish etish uchun yaratilgan.',
        '[Демонстрационная статья] Данная запись создана для демонстрации структуры страницы научной статьи и метаданных.',
        '[Sample Article] This sample entry demonstrates the electronic scientific article view, semantic scholarly metadata, and archive structure.',
        'madaniy meros, muzeyshunoslik, raqamlashtirish, Lazgi, Avesto',
        'культурное наследие, музееведение, оцифровка, Лазги, Авесто',
        'cultural heritage, museology, digitization, Lazgi, Avesto',
        'uz',
        '[Namunaviy matn] Haqiqiy ilmiy maqola matni va PDF fayli tahririyat moderatsiyasidan so‘ng nashr etiladi.',
        NULL,
        1,
        12,
        CURRENT_DATE,
        TRUE,
        'published'
      ) ON CONFLICT (slug) DO UPDATE SET title_uz = EXCLUDED.title_uz RETURNING id`,
      [issueId]
    );

    await client.query(
      `INSERT INTO article_authors (article_id, author_id, author_order)
       VALUES ($1, $2, 1)
       ON CONFLICT (article_id, author_id) DO NOTHING`,
      [articleRes.rows[0].id, authorId]
    );

    // 8. Demo Tourism Packages + Itineraries + Availability
    const packages = [
      {
        slug: 'demo-lazgi-avesto-heritage-day-tour',
        title_uz: 'Lazgi & Avesto Madaniy Meros Sayohati (Namuna)',
        title_ru: 'Культурный тур «Наследие Лазги и Авесто» (Образец)',
        title_en: 'Lazgi & Avesto Cultural Heritage Tour (Sample)',
        short_uz: 'Muzey zallari, madaniy meros obyektlari va ekskursiya dasturi bo‘yicha namunaviy paket.',
        short_ru: 'Демонстрационный туристический пакет по залам музея и объектам наследия.',
        short_en: 'Sample cultural heritage itinerary featuring curated museum halls and guided exploration.',
        desc_uz:
          '[Namunaviy turistik paket] Paket narxi, marshrut va xizmatlar tarkibi turizm menejeri tomonidan admin panelda belgilanadi.',
        desc_ru:
          '[Демонстрационный пакет] Стоимость, маршрут и включённые услуги настраиваются менеджером туризма в админ-панели.',
        desc_en:
          '[Sample Tour Package] Final pricing, schedule, and service details are configured by the Tourism Manager in the Admin Panel.',
        destination: 'Xorazm (namuna)',
        package_type: 'cultural',
        duration_days: 1,
        price: 0,
        currency: 'UZS',
        max_people: 20,
        cover_image: '/images/khorezm-tourism.jpg',
        is_featured: true,
      },
      {
        slug: 'demo-khorezm-historical-route-2days',
        title_uz: 'Xorazm Tarixiy Yo‘nalishi — 2 kunlik dastur (Namuna)',
        title_ru: 'Исторический маршрут Хорезма — 2 дня (Образец)',
        title_en: 'Khorezm Historical Heritage Route — 2 Days (Sample)',
        short_uz: 'Muzey ekspozitsiyalari va tarixiy yodgorliklarni qamrab oluvchi namunaviy marshrut.',
        short_ru: 'Демонстрационный двухдневный маршрут по музейным экспозициям и памятникам.',
        short_en: 'Sample two-day heritage program combining museum visits with historical landmarks.',
        desc_uz:
          '[Namunaviy turistik paket] Ikki kunlik tarixiy yo‘nalish dasturi va xizmatlar tarkibi turizm menejeri tomonidan admin panelda tahrirlanadi.',
        desc_ru:
          '[Демонстрационный пакет] Двухдневная программа маршрута и стоимость настраиваются в панели администратора.',
        desc_en:
          '[Sample Tour Package] Full two-day itinerary, pricing, and availability dates are editable via the Admin Panel.',
        destination: 'Xorazm — Xiva (namuna)',
        package_type: 'heritage',
        duration_days: 2,
        price: 0,
        currency: 'UZS',
        max_people: 15,
        cover_image: '/images/khorezm-tourism.jpg',
        is_featured: true,
      },
    ];

    for (const pkg of packages) {
      const pkgRes = await client.query<{ id: string }>(
        `INSERT INTO tour_packages (
          slug, title_uz, title_ru, title_en,
          short_description_uz, short_description_ru, short_description_en,
          description_uz, description_ru, description_en,
          destination, package_type, duration_days, price, currency, max_people,
          included_services_uz, included_services_ru, included_services_en,
          excluded_services_uz, excluded_services_ru, excluded_services_en,
          cover_image, is_featured, is_demo, status
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,
          '["Gid xizmati (namuna)", "Muzeyga kirish (namuna)"]'::jsonb,
          '["Услуги гида (образец)", "Вход в музей (образец)"]'::jsonb,
          '["Guided tour (sample)", "Museum entry (sample)"]'::jsonb,
          '["Shaxsiy xarajatlar (namuna)"]'::jsonb,
          '["Личные расходы (образец)"]'::jsonb,
          '["Personal expenses (sample)"]'::jsonb,
          $17,$18,TRUE,'published'
        ) ON CONFLICT (slug) DO UPDATE SET title_uz = EXCLUDED.title_uz RETURNING id`,
        [
          pkg.slug,
          pkg.title_uz,
          pkg.title_ru,
          pkg.title_en,
          pkg.short_uz,
          pkg.short_ru,
          pkg.short_en,
          pkg.desc_uz,
          pkg.desc_ru,
          pkg.desc_en,
          pkg.destination,
          pkg.package_type,
          pkg.duration_days,
          pkg.price,
          pkg.currency,
          pkg.max_people,
          pkg.cover_image,
          pkg.is_featured,
        ]
      );

      const packageId = pkgRes.rows[0].id;

      // Seed itinerary if empty
      const existingItin = await client.query(
        'SELECT 1 FROM tour_itineraries WHERE package_id = $1 LIMIT 1',
        [packageId]
      );
      if (!existingItin.rowCount) {
        for (let day = 1; day <= pkg.duration_days; day++) {
          await client.query(
            `INSERT INTO tour_itineraries (
              package_id, day_number, title_uz, title_ru, title_en,
              description_uz, description_ru, description_en, location, sort_order
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [
              packageId,
              day,
              `${day}-kun dasturi (Namuna)`,
              `Программа дня ${day} (Образец)`,
              `Day ${day} Program (Sample)`,
              '[Namunaviy reja] Kunlik marshrut tafsilotlari admin paneldan tahrirlanadi.',
              '[Демонстрационный план] Подробности маршрута редактируются в админ-панели.',
              '[Sample Schedule] Daily itinerary details are editable via the Admin CMS.',
              pkg.destination,
              day,
            ]
          );
        }
      }

      // Seed next 14 days of open availability
      for (let offset = 1; offset <= 14; offset++) {
        await client.query(
          `INSERT INTO tour_availability (package_id, available_date, capacity, reserved_count, status)
           VALUES ($1, CURRENT_DATE + ($2 || ' days')::interval, $3, 0, 'open')
           ON CONFLICT (package_id, available_date) DO NOTHING`,
          [packageId, offset, pkg.max_people]
        );
      }
    }

    await client.query('COMMIT');
    console.log('[DB] Seed completed successfully.');
    console.log('[DB] Default Super Admin login: admin@lazgi-avesto.local / Admin1234!');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('[DB] Seed failed:', err);
  process.exit(1);
});
