-- ============================================================================
-- LAZGI & AVESTO — 002 Indexes & PostgreSQL Row-Level Security (RLS)
-- ============================================================================

-- Performance indexes on filter, search, foreign key and sorting columns
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON activity_logs(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_media_bucket_public ON media(bucket, is_public, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_journal_issues_year_status ON journal_issues(publication_year DESC, status);
CREATE INDEX IF NOT EXISTS idx_articles_issue_status ON articles(issue_id, status);
CREATE INDEX IF NOT EXISTS idx_articles_language_status ON articles(language, status);
CREATE INDEX IF NOT EXISTS idx_article_authors_article ON article_authors(article_id, author_order);
CREATE INDEX IF NOT EXISTS idx_article_submissions_status ON article_submissions(status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_editorial_reviews_submission ON editorial_reviews(submission_id, created_at DESC);

-- ============================================================================
-- HELPER FUNCTIONS FOR POSTGRESQL RLS SESSION CONTEXT
-- Node.js sets `SET LOCAL app.user_id = ...` and `SET LOCAL app.user_roles = ...`
-- inside transactional DB contexts so PostgreSQL enforces RLS directly.
-- ============================================================================

CREATE OR REPLACE FUNCTION app_has_any_role(required_roles TEXT[])
RETURNS BOOLEAN AS $$
DECLARE
  roles_csv TEXT;
  user_roles_arr TEXT[];
BEGIN
  roles_csv := COALESCE(current_setting('app.user_roles', true), '');
  IF roles_csv = '' THEN
    RETURN FALSE;
  END IF;
  user_roles_arr := string_to_array(roles_csv, ',');
  RETURN user_roles_arr && required_roles;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS UUID AS $$
DECLARE
  uid TEXT;
BEGIN
  uid := COALESCE(current_setting('app.user_id', true), '');
  IF uid = '' THEN
    RETURN NULL;
  END IF;
  RETURN uid::uuid;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- Enable RLS on all domain tables (note: superuser bypasses RLS unless FORCE is used;
-- application role in production should be a non-superuser role, and Node.js RBAC
-- middleware additionally enforces all rules).
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Media policies (private submissions never exposed publicly)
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

-- Journal issues & articles policies
DROP POLICY IF EXISTS journal_issues_select_policy ON journal_issues;
CREATE POLICY journal_issues_select_policy ON journal_issues
  FOR SELECT USING (
    status = 'published' OR app_has_any_role(ARRAY['super_admin', 'journal_editor', 'content_editor'])
  );

DROP POLICY IF EXISTS journal_issues_write_policy ON journal_issues;
CREATE POLICY journal_issues_write_policy ON journal_issues
  FOR ALL USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']))
  WITH CHECK (app_has_any_role(ARRAY['super_admin', 'journal_editor']));

DROP POLICY IF EXISTS articles_select_policy ON articles;
CREATE POLICY articles_select_policy ON articles
  FOR SELECT USING (
    status = 'published' OR app_has_any_role(ARRAY['super_admin', 'journal_editor', 'content_editor'])
  );

DROP POLICY IF EXISTS articles_write_policy ON articles;
CREATE POLICY articles_write_policy ON articles
  FOR ALL USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']))
  WITH CHECK (app_has_any_role(ARRAY['super_admin', 'journal_editor']));

-- Article submissions: public can INSERT, only journal editors & super_admin can SELECT/UPDATE/DELETE
DROP POLICY IF EXISTS submissions_insert_policy ON article_submissions;
CREATE POLICY submissions_insert_policy ON article_submissions
  FOR INSERT WITH CHECK (TRUE);

DROP POLICY IF EXISTS submissions_manage_policy ON article_submissions;
CREATE POLICY submissions_manage_policy ON article_submissions
  FOR SELECT USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']));

DROP POLICY IF EXISTS submissions_update_policy ON article_submissions;
CREATE POLICY submissions_update_policy ON article_submissions
  FOR UPDATE USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']))
  WITH CHECK (app_has_any_role(ARRAY['super_admin', 'journal_editor']));

DROP POLICY IF EXISTS editorial_reviews_policy ON editorial_reviews;
CREATE POLICY editorial_reviews_policy ON editorial_reviews
  FOR ALL USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']))
  WITH CHECK (app_has_any_role(ARRAY['super_admin', 'journal_editor']));

-- Activity logs: only admins can read
DROP POLICY IF EXISTS activity_logs_select_policy ON activity_logs;
CREATE POLICY activity_logs_select_policy ON activity_logs
  FOR SELECT USING (app_has_any_role(ARRAY['super_admin', 'journal_editor']));
