-- ============================================================================
-- LAZGI & AVESTO — 004 Remove Tourism & Booking Tables, Roles, Buckets, Settings
-- Idempotent migration for both existing and fresh databases.
-- ============================================================================

-- 1. Drop all tourism & booking tables
DROP TABLE IF EXISTS booking_status_history CASCADE;
DROP TABLE IF EXISTS tour_bookings CASCADE;
DROP TABLE IF EXISTS tour_availability CASCADE;
DROP TABLE IF EXISTS tour_itineraries CASCADE;
DROP TABLE IF EXISTS tour_packages CASCADE;

-- 2. Remove tourism_manager role assignments and demo tourism account
DELETE FROM user_roles WHERE role = 'tourism_manager';
DELETE FROM profiles WHERE email = 'tourism@lazgi-avesto.local';

-- Update user_roles CHECK constraint to exclude tourism_manager
ALTER TABLE user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check CHECK (
  role IN ('super_admin', 'journal_editor', 'content_editor')
);

-- 3. Remove tourism-media rows and update media bucket CHECK constraint
DELETE FROM media WHERE bucket = 'tourism-media';
ALTER TABLE media DROP CONSTRAINT IF EXISTS media_bucket_check;
ALTER TABLE media ADD CONSTRAINT media_bucket_check CHECK (
  bucket IN ('site-media', 'journal-pdfs', 'journal-covers', 'article-submissions', 'user-avatars')
);

-- 4. Refresh RLS policies without tourism_manager
DROP POLICY IF EXISTS media_select_policy ON media;
CREATE POLICY media_select_policy ON media
  FOR SELECT USING (
    (is_public = TRUE AND bucket <> 'article-submissions')
    OR app_has_any_role(ARRAY['super_admin', 'journal_editor', 'content_editor'])
  );

DROP POLICY IF EXISTS media_write_policy ON media;
CREATE POLICY media_write_policy ON media
  FOR ALL USING (
    app_has_any_role(ARRAY['super_admin', 'journal_editor', 'content_editor'])
  )
  WITH CHECK (
    app_has_any_role(ARRAY['super_admin', 'journal_editor', 'content_editor'])
  );

DROP POLICY IF EXISTS activity_logs_select_policy ON activity_logs;
CREATE POLICY activity_logs_select_policy ON activity_logs
  FOR SELECT USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']));

-- 5. Clean site_settings (remove showFeaturedTours and update hero subtitle & cover image)
UPDATE site_settings
SET value = jsonb_build_object(
  'showHero', COALESCE((value->>'showHero')::boolean, true),
  'showLatestJournal', COALESCE((value->>'showLatestJournal')::boolean, true)
),
updated_at = NOW()
WHERE key = 'homepage_blocks';

UPDATE site_settings
SET value = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        value,
        '{subtitle_uz}',
        to_jsonb('Xorazm madaniy merosi, Lazgi san’ati va Avesto tadqiqotlariga bag‘ishlangan uch tilli elektron ilmiy jurnal platformasi.'::text)
      ),
      '{subtitle_ru}',
      to_jsonb('Трёхъязычная платформа электронного научного журнала, посвящённого культурному наследию Хорезма, искусству Лазги и исследованиям Авесты.'::text)
    ),
    '{subtitle_en}',
    to_jsonb('A trilingual electronic scientific journal platform dedicated to Khorezm cultural heritage, Lazgi studies, and Avesta scholarship.'::text)
  ),
  '{cover_image}',
  to_jsonb(
    (CASE
      WHEN value->>'cover_image' IN ('/images/khorezm-tourism.jpg', '/images/hero-museum.jpg')
        OR COALESCE(value->>'cover_image', '') = ''
      THEN '/images/avesto-heritage.jpg'
      ELSE value->>'cover_image'
    END)::text
  )
),
updated_at = NOW()
WHERE key = 'hero';

-- 6. Clean tourism references in seeded journal description/aims
UPDATE journals
SET
  description_uz = 'Madaniy meros, san’atshunoslik, tarix va arxeologiya yo‘nalishlaridagi tadqiqotlar uchun elektron ilmiy nashr.',
  description_ru = 'Электронное научное издание для исследований в области культурного наследия, искусствоведения, истории и археологии.',
  description_en = 'An electronic peer-reviewed scientific journal dedicated to cultural heritage, art studies, history, and archaeology.',
  aims_scope_uz = 'Jurnal Xorazm madaniy merosi, Lazgi san’ati, Avesto tadqiqotlari va tarixiy-arxeologik izlanishlar bo‘yicha ilmiy maqolalarni qabul qiladi.',
  aims_scope_ru = 'Журнал принимает научные статьи по культурному наследию Хорезма, искусству Лазги, исследованиям Авесты и историко-археологическим изысканиям.',
  aims_scope_en = 'The journal welcomes original scholarly manuscripts covering Khorezm heritage, Lazgi studies, Avesta scholarship, and historical-archaeological research.'
WHERE description_en LIKE '%tourism%' OR aims_scope_en LIKE '%tourism%';
