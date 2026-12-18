-- ============================================================================
-- LAZGI & AVESTO — 001 Initial Normalized PostgreSQL Schema
-- Backend: Node.js + Express + PostgreSQL
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. SYSTEM & AUTH TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone VARCHAR(50),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL CHECK (
    role IN ('super_admin', 'journal_editor', 'content_editor')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
  key VARCHAR(120) PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id VARCHAR(120),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. MEDIA STORAGE TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket VARCHAR(80) NOT NULL CHECK (
    bucket IN ('site-media', 'journal-pdfs', 'journal-covers', 'article-submissions', 'user-avatars')
  ),
  file_name VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL UNIQUE,
  file_type VARCHAR(30) NOT NULL CHECK (file_type IN ('image', 'video', 'pdf', 'document')),
  mime_type VARCHAR(120) NOT NULL,
  file_size BIGINT NOT NULL CHECK (file_size >= 0),
  alt_text VARCHAR(300) DEFAULT '',
  category VARCHAR(80) DEFAULT 'general',
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. ELECTRONIC SCIENTIFIC JOURNAL TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS journals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_uz VARCHAR(300) NOT NULL,
  title_ru VARCHAR(300) NOT NULL DEFAULT '',
  title_en VARCHAR(300) NOT NULL DEFAULT '',
  description_uz TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  aims_scope_uz TEXT NOT NULL DEFAULT '',
  aims_scope_ru TEXT NOT NULL DEFAULT '',
  aims_scope_en TEXT NOT NULL DEFAULT '',
  author_guidelines_uz TEXT NOT NULL DEFAULT '',
  author_guidelines_ru TEXT NOT NULL DEFAULT '',
  author_guidelines_en TEXT NOT NULL DEFAULT '',
  ethics_uz TEXT NOT NULL DEFAULT '',
  ethics_ru TEXT NOT NULL DEFAULT '',
  ethics_en TEXT NOT NULL DEFAULT '',
  editorial_board JSONB NOT NULL DEFAULT '[]'::jsonb,
  issn VARCHAR(60),
  frequency VARCHAR(120) NOT NULL DEFAULT '',
  website_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journal_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_id UUID NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
  slug VARCHAR(180) NOT NULL UNIQUE,
  volume VARCHAR(40) NOT NULL,
  issue_number VARCHAR(40) NOT NULL,
  publication_year INT NOT NULL CHECK (publication_year >= 1900 AND publication_year <= 2100),
  publication_date DATE,
  title_uz VARCHAR(300) NOT NULL,
  title_ru VARCHAR(300) NOT NULL DEFAULT '',
  title_en VARCHAR(300) NOT NULL DEFAULT '',
  description_uz TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  cover_image TEXT,
  pdf_url TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(220) NOT NULL,
  affiliation VARCHAR(300) NOT NULL DEFAULT '',
  email VARCHAR(255),
  orcid VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID REFERENCES journal_issues(id) ON DELETE SET NULL,
  slug VARCHAR(200) NOT NULL UNIQUE,
  title_uz VARCHAR(400) NOT NULL,
  title_ru VARCHAR(400) NOT NULL DEFAULT '',
  title_en VARCHAR(400) NOT NULL DEFAULT '',
  abstract_uz TEXT NOT NULL DEFAULT '',
  abstract_ru TEXT NOT NULL DEFAULT '',
  abstract_en TEXT NOT NULL DEFAULT '',
  keywords_uz TEXT NOT NULL DEFAULT '',
  keywords_ru TEXT NOT NULL DEFAULT '',
  keywords_en TEXT NOT NULL DEFAULT '',
  language VARCHAR(10) NOT NULL DEFAULT 'uz' CHECK (language IN ('uz', 'ru', 'en')),
  full_text TEXT NOT NULL DEFAULT '',
  pdf_url TEXT,
  doi VARCHAR(160),
  start_page INT CHECK (start_page IS NULL OR start_page > 0),
  end_page INT CHECK (end_page IS NULL OR end_page > 0),
  publication_date DATE,
  citation_text TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_page IS NULL OR start_page IS NULL OR end_page >= start_page)
);

CREATE TABLE IF NOT EXISTS article_authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
  author_order INT NOT NULL DEFAULT 1,
  UNIQUE (article_id, author_id)
);

CREATE TABLE IF NOT EXISTS article_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_code VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(400) NOT NULL,
  abstract TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '',
  language VARCHAR(10) NOT NULL DEFAULT 'uz' CHECK (language IN ('uz', 'ru', 'en')),
  scientific_field VARCHAR(200) NOT NULL DEFAULT '',
  corresponding_author_name VARCHAR(220) NOT NULL,
  co_authors TEXT DEFAULT '',
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  affiliation VARCHAR(300) NOT NULL,
  file_url TEXT NOT NULL,
  file_name VARCHAR(255) NOT NULL DEFAULT '',
  additional_note TEXT DEFAULT '',
  ethics_accepted BOOLEAN NOT NULL DEFAULT FALSE CHECK (ethics_accepted = TRUE),
  status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'under_review', 'revision_requested', 'accepted', 'rejected', 'published')
  ),
  editor_note TEXT DEFAULT '',
  published_article_id UUID REFERENCES articles(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS editorial_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES article_submissions(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  old_status VARCHAR(30),
  decision VARCHAR(30) NOT NULL CHECK (
    decision IN ('pending', 'under_review', 'revision_requested', 'accepted', 'rejected', 'published')
  ),
  comments TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'journals', 'journal_issues', 'articles', 'article_submissions'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;
