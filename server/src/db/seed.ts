import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

/**
 * Seeds initial demo data and default admin accounts.
 * IMPORTANT: All sample editorial entries are explicitly marked `is_demo = true`
 * and avoid fabricating official ISSN, DOI, real addresses, phone numbers, or unverified claims.
 */
async function seed() {
  console.log('[DB] Seeding LAZGI & AVESTO database...');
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
        fullName: 'Journal Editor (Demo)',
        email: 'journal@lazgi-avesto.local',
        roles: ['journal_editor'],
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
        showLatestJournal: true,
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
        title_uz: 'LAZGI & AVESTO',
        title_ru: 'ЛАЗГИ И АВЕСТО',
        title_en: 'LAZGI & AVESTO',
        subtitle_uz:
          'Xorazm madaniy merosi, Lazgi san’ati va Avesto tadqiqotlariga bag‘ishlangan uch tilli elektron ilmiy jurnal platformasi.',
        subtitle_ru:
          'Трёхъязычная платформа электронного научного журнала, посвящённого культурному наследию Хорезма, искусству Лазги и исследованиям Авесты.',
        subtitle_en:
          'A trilingual electronic scientific journal platform dedicated to Khorezm cultural heritage, Lazgi studies, and Avesta scholarship.',
        cover_image: '/images/avesto-heritage.jpg',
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

    // 3. Electronic Scientific Journal (ISSN left NULL until entered by admin)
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
          'Madaniy meros, san’atshunoslik, tarix va arxeologiya yo‘nalishlaridagi tadqiqotlar uchun elektron ilmiy nashr.',
          'Электронное научное издание для исследований в области культурного наследия, искусствоведения, истории и археологии.',
          'An electronic peer-reviewed scientific journal dedicated to cultural heritage, art studies, history, and archaeology.',
          'Jurnal Xorazm madaniy merosi, Lazgi san’ati, Avesto tadqiqotlari va tarixiy-arxeologik izlanishlar bo‘yicha ilmiy maqolalarni qabul qiladi.',
          'Журнал принимает научные статьи по культурному наследию Хорезма, искусству Лазги, исследованиям Авесты и историко-археологическим изысканиям.',
          'The journal welcomes original scholarly manuscripts covering Khorezm heritage, Lazgi studies, Avesta scholarship, and historical-archaeological research.',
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
         VALUES ('Tahririyat (Namuna)', 'Lazgi & Avesto Editorial Office')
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
        'Madaniy merosni raqamli saqlash va tadqiqot yondashuvlari (Namuna)',
        'Цифровое сохранение культурного наследия и исследовательские подходы (Образец)',
        'Digital Preservation of Cultural Heritage and Research Approaches (Sample)',
        '[Namunaviy maqola] Ushbu yozuv elektron ilmiy jurnal maqola sahifasi, metama’lumotlar va iqtibos bloklarini namoyish etish uchun yaratilgan.',
        '[Демонстрационная статья] Данная запись создана для демонстрации структуры страницы научной статьи и метаданных.',
        '[Sample Article] This sample entry demonstrates the electronic scientific article view, semantic scholarly metadata, and archive structure.',
        'madaniy meros, raqamlashtirish, Lazgi, Avesto',
        'культурное наследие, оцифровка, Лазги, Авесто',
        'cultural heritage, digitization, Lazgi, Avesto',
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
