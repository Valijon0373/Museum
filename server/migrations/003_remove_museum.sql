-- ============================================================================
-- LAZGI & AVESTO — 003 Remove Museum Tables, Roles, Buckets, and Settings
-- Idempotent migration for both existing and fresh databases.
-- ============================================================================

-- 1. Drop all museum domain tables
DROP TABLE IF EXISTS artifact_media CASCADE;
DROP TABLE IF EXISTS artifacts CASCADE;
DROP TABLE IF EXISTS museum_categories CASCADE;
DROP TABLE IF EXISTS museum_pages CASCADE;
DROP TABLE IF EXISTS exhibitions CASCADE;

-- 2. Remove museum_admin role assignments and demo museum account
DELETE FROM user_roles WHERE role = 'museum_admin';
DELETE FROM profiles WHERE email = 'museum@lazgi-avesto.local';

-- Update user_roles CHECK constraint to exclude museum_admin
ALTER TABLE user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_check CHECK (
  role IN ('super_admin', 'journal_editor', 'tourism_manager', 'content_editor')
);

-- 3. Remove museum-media rows and replace bucket with site-media
DELETE FROM media WHERE bucket = 'museum-media';
ALTER TABLE media DROP CONSTRAINT IF EXISTS media_bucket_check;
ALTER TABLE media ADD CONSTRAINT media_bucket_check CHECK (
  bucket IN ('site-media', 'journal-pdfs', 'journal-covers', 'article-submissions', 'tourism-media', 'user-avatars')
);

-- 4. Refresh RLS policies without museum_admin
DROP POLICY IF EXISTS media_select_policy ON media;
CREATE POLICY media_select_policy ON media
  FOR SELECT USING (
    (is_public = TRUE AND bucket <> 'article-submissions')
    OR app_has_any_role(ARRAY['super_admin', 'journal_editor', 'tourism_manager', 'content_editor'])
  );

DROP POLICY IF EXISTS media_write_policy ON media;
CREATE POLICY media_write_policy ON media
  FOR ALL USING (
    app_has_any_role(ARRAY['super_admin', 'journal_editor', 'tourism_manager', 'content_editor'])
  )
  WITH CHECK (
    app_has_any_role(ARRAY['super_admin', 'journal_editor', 'tourism_manager', 'content_editor'])
  );

DROP POLICY IF EXISTS activity_logs_select_policy ON activity_logs;
CREATE POLICY activity_logs_select_policy ON activity_logs
  FOR SELECT USING (app_has_any_role(ARRAY['super_admin', 'journal_editor', 'tourism_manager']));

-- 5. Clean site_settings (remove museum homepage blocks and museum hero text/image)
UPDATE site_settings
SET value = jsonb_build_object(
  'showHero', COALESCE((value->>'showHero')::boolean, true),
  'showLatestJournal', COALESCE((value->>'showLatestJournal')::boolean, true),
  'showFeaturedTours', COALESCE((value->>'showFeaturedTours')::boolean, true)
),
updated_at = NOW()
WHERE key = 'homepage_blocks';

UPDATE site_settings
SET value = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        value,
        '{title_uz}',
        to_jsonb(
          CASE
            WHEN value->>'title_uz' = 'LAZGI & AVESTO MUZEYI' THEN 'LAZGI & AVESTO'
            ELSE COALESCE(value->>'title_uz', 'LAZGI & AVESTO')
          END
        )
      ),
      '{title_ru}',
      to_jsonb(
        CASE
          WHEN value->>'title_ru' = 'МУЗЕЙ ЛАЗГИ И АВЕСТО' THEN 'ЛАЗГИ И АВЕСТО'
          ELSE COALESCE(value->>'title_ru', 'ЛАЗГИ И АВЕСТО')
        END
      )
    ),
    '{title_en}',
    to_jsonb(
      CASE
        WHEN value->>'title_en' = 'LAZGI & AVESTO MUSEUM' THEN 'LAZGI & AVESTO'
        ELSE COALESCE(value->>'title_en', 'LAZGI & AVESTO')
      END
    )
  ),
  '{cover_image}',
  to_jsonb(
    CASE
      WHEN value->>'cover_image' = '/images/hero-museum.jpg' OR COALESCE(value->>'cover_image', '') = ''
      THEN '/images/khorezm-tourism.jpg'
      ELSE value->>'cover_image'
    END
  )
),
updated_at = NOW()
WHERE key = 'hero';

-- 6. Clean museum references in seeded demo records (if present)
UPDATE authors
SET affiliation = 'Lazgi & Avesto Editorial Office'
WHERE affiliation = 'Lazgi & Avesto Museum Editorial Office';

UPDATE journals
SET
  aims_scope_uz = REPLACE(aims_scope_uz, 'muzeyshunoslik va ', ''),
  aims_scope_ru = REPLACE(aims_scope_ru, 'музееведению и ', ''),
  aims_scope_en = REPLACE(aims_scope_en, 'museology, and ', 'and ')
WHERE aims_scope_en LIKE '%museology%';

UPDATE articles
SET
  title_uz = 'Madaniy merosni raqamli saqlash va tadqiqot yondashuvlari (Namuna)',
  title_ru = 'Цифровое сохранение культурного наследия и исследовательские подходы (Образец)',
  title_en = 'Digital Preservation of Cultural Heritage and Research Approaches (Sample)',
  keywords_uz = 'madaniy meros, raqamlashtirish, Lazgi, Avesto',
  keywords_ru = 'культурное наследие, оцифровка, Лазги, Авесто',
  keywords_en = 'cultural heritage, digitization, Lazgi, Avesto'
WHERE slug = 'demo-digital-preservation-cultural-heritage' AND is_demo = TRUE;
