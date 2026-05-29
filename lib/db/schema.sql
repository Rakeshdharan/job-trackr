-- Job Application Tracker Database Schema
-- SQLite database: data/tracker.db

PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- =============================================
-- DOCUMENTS VAULT (Resume / Cover Letter versions)
-- =============================================
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('resume', 'cover_letter', 'custom')),
  name TEXT NOT NULL,
  content_text TEXT NOT NULL,  -- extracted text for AI scoring
  file_path TEXT,              -- path to original file (PDF etc.)
  version INTEGER NOT NULL DEFAULT 1,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =============================================
-- JOBS (Discovered from job boards)
-- =============================================
CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT,
  remote INTEGER DEFAULT 0,
  source TEXT NOT NULL CHECK(source IN ('linkedin','indeed','xing','stepstone','manual','other')),
  url TEXT UNIQUE,
  jd_text TEXT,               -- full job description text
  salary_range TEXT,
  posted_at TEXT,
  scraped_at TEXT NOT NULL DEFAULT (datetime('now')),
  match_score REAL,           -- 0-100 AI match score
  match_breakdown TEXT,       -- JSON: {strengths, gaps, recommendation}
  status TEXT NOT NULL DEFAULT 'discovered' 
    CHECK(status IN ('discovered','saved','applied','interview','offer','rejected','withdrawn')),
  is_archived INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =============================================
-- APPLICATIONS (Submitted job applications)
-- =============================================
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now')),
  resume_doc_id INTEGER REFERENCES documents(id),
  cover_letter_doc_id INTEGER REFERENCES documents(id),
  custom_answers TEXT,        -- JSON array: [{question, answer}]
  application_url TEXT,       -- link to ATS application
  contact_person TEXT,
  contact_email TEXT,
  referral TEXT,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK(status IN ('submitted','under_review','interview_scheduled','offer_received','rejected','withdrawn')),
  status_updated_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =============================================
-- STATUS HISTORY (Audit trail)
-- =============================================
CREATE TABLE IF NOT EXISTS status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by TEXT NOT NULL DEFAULT 'user' CHECK(changed_by IN ('user','email_sync','manual')),
  note TEXT,
  changed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =============================================
-- EMAIL THREADS (Linked to applications)
-- =============================================
CREATE TABLE IF NOT EXISTS email_threads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER REFERENCES applications(id) ON DELETE SET NULL,
  gmail_thread_id TEXT UNIQUE,
  gmail_message_id TEXT,
  subject TEXT,
  sender TEXT,
  received_at TEXT,
  snippet TEXT,
  body_text TEXT,
  classified_status TEXT,     -- what AI classified this email as
  processed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =============================================
-- SEARCH PROFILES (Your job search preferences)
-- =============================================
CREATE TABLE IF NOT EXISTS search_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT 'Default',
  keywords TEXT NOT NULL,      -- JSON array of keywords
  location TEXT,
  remote_only INTEGER DEFAULT 0,
  min_match_score REAL DEFAULT 60,
  boards TEXT NOT NULL DEFAULT '["linkedin","indeed","xing","stepstone"]',
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =============================================
-- SETTINGS
-- =============================================
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Default settings
INSERT OR IGNORE INTO settings (key, value) VALUES
  ('gemini_api_key', ''),
  ('gmail_client_id', ''),
  ('gmail_client_secret', ''),
  ('gmail_refresh_token', ''),
  ('sync_hour', '8'),
  ('min_match_score', '60'),
  ('app_version', '1.0.0');

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_match_score ON jobs(match_score);
CREATE INDEX IF NOT EXISTS idx_jobs_source ON jobs(source);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_email_threads_application_id ON email_threads(application_id);
CREATE INDEX IF NOT EXISTS idx_status_history_application_id ON status_history(application_id);
