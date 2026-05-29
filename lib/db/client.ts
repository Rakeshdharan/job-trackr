import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'tracker.db');
const SCHEMA_PATH = path.join(process.cwd(), 'lib', 'db', 'schema.sql');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    
    // Initialize schema if fresh
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    _db.exec(schema);
  }
  return _db;
}

// =============================================
// JOBS
// =============================================
export interface Job {
  id: number;
  title: string;
  company: string;
  location?: string;
  remote: number;
  source: string;
  url?: string;
  jd_text?: string;
  salary_range?: string;
  posted_at?: string;
  scraped_at: string;
  match_score?: number;
  match_breakdown?: string;
  status: string;
  is_archived: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: number;
  job_id: number;
  applied_at: string;
  resume_doc_id?: number;
  cover_letter_doc_id?: number;
  custom_answers?: string;
  application_url?: string;
  contact_person?: string;
  contact_email?: string;
  referral?: string;
  status: string;
  status_updated_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: number;
  type: string;
  name: string;
  content_text: string;
  file_path?: string;
  version: number;
  is_default: number;
  created_at: string;
  updated_at: string;
}

export interface EmailThread {
  id: number;
  application_id?: number;
  gmail_thread_id?: string;
  gmail_message_id?: string;
  subject?: string;
  sender?: string;
  received_at?: string;
  snippet?: string;
  body_text?: string;
  classified_status?: string;
  processed: number;
  created_at: string;
}

// =============================================
// JOB QUERIES
// =============================================
export const db = {
  jobs: {
    getAll: (filters?: { status?: string; minScore?: number; archived?: boolean }) => {
      const d = getDb();
      let query = 'SELECT * FROM jobs WHERE 1=1';
      const params: (string | number)[] = [];
      
      if (filters?.status) { query += ' AND status = ?'; params.push(filters.status); }
      if (filters?.minScore) { query += ' AND match_score >= ?'; params.push(filters.minScore); }
      if (!filters?.archived) { query += ' AND is_archived = 0'; }
      query += ' ORDER BY match_score DESC, scraped_at DESC';
      
      return d.prepare(query).all(...params) as Job[];
    },
    
    getById: (id: number) => {
      return getDb().prepare('SELECT * FROM jobs WHERE id = ?').get(id) as Job | undefined;
    },
    
    create: (job: Omit<Job, 'id' | 'scraped_at' | 'created_at' | 'updated_at'>) => {
      const d = getDb();
      const result = d.prepare(`
        INSERT OR IGNORE INTO jobs (title, company, location, remote, source, url, jd_text, 
          salary_range, posted_at, match_score, match_breakdown, status, is_archived, notes)
        VALUES (@title, @company, @location, @remote, @source, @url, @jd_text,
          @salary_range, @posted_at, @match_score, @match_breakdown, @status, @is_archived, @notes)
      `).run(job);
      return result.lastInsertRowid as number;
    },
    
    update: (id: number, updates: Partial<Job>) => {
      const d = getDb();
      const fields = Object.keys(updates).map(k => `${k} = @${k}`).join(', ');
      d.prepare(`UPDATE jobs SET ${fields}, updated_at = datetime('now') WHERE id = @id`)
        .run({ ...updates, id });
    },
    
    getStats: () => {
      const d = getDb();
      return {
        total: (d.prepare('SELECT COUNT(*) as c FROM jobs WHERE is_archived = 0').get() as { c: number }).c,
        byStatus: d.prepare('SELECT status, COUNT(*) as count FROM jobs WHERE is_archived = 0 GROUP BY status').all(),
        avgScore: (d.prepare('SELECT AVG(match_score) as avg FROM jobs WHERE match_score IS NOT NULL').get() as { avg: number }).avg,
      };
    }
  },

  applications: {
    getAll: () => {
      return getDb().prepare(`
        SELECT a.*, j.title, j.company, j.location, j.source, j.match_score, j.url as job_url
        FROM applications a
        JOIN jobs j ON a.job_id = j.id
        ORDER BY a.applied_at DESC
      `).all() as (Application & { title: string; company: string; location: string; source: string; match_score: number; job_url: string })[];
    },
    
    getById: (id: number) => {
      return getDb().prepare(`
        SELECT a.*, j.title, j.company, j.location, j.jd_text, j.source, j.match_score, j.url as job_url
        FROM applications a JOIN jobs j ON a.job_id = j.id
        WHERE a.id = ?
      `).get(id);
    },
    
    create: (app: Omit<Application, 'id' | 'created_at' | 'updated_at'>) => {
      const d = getDb();
      const result = d.prepare(`
        INSERT INTO applications (job_id, applied_at, resume_doc_id, cover_letter_doc_id, 
          custom_answers, application_url, contact_person, contact_email, referral, status, notes)
        VALUES (@job_id, @applied_at, @resume_doc_id, @cover_letter_doc_id,
          @custom_answers, @application_url, @contact_person, @contact_email, @referral, @status, @notes)
      `).run(app);
      
      // Update job status
      d.prepare("UPDATE jobs SET status = 'applied', updated_at = datetime('now') WHERE id = ?")
        .run(app.job_id);
      
      return result.lastInsertRowid as number;
    },
    
    updateStatus: (id: number, newStatus: string, changedBy: string = 'user', note?: string) => {
      const d = getDb();
      const current = d.prepare('SELECT status FROM applications WHERE id = ?').get(id) as { status: string } | undefined;
      
      d.prepare(`
        UPDATE applications SET status = ?, status_updated_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ?
      `).run(newStatus, id);
      
      d.prepare(`
        INSERT INTO status_history (application_id, old_status, new_status, changed_by, note)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, current?.status, newStatus, changedBy, note ?? null);
    },
    
    getStats: () => {
      const d = getDb();
      return {
        total: (d.prepare('SELECT COUNT(*) as c FROM applications').get() as { c: number }).c,
        byStatus: d.prepare('SELECT status, COUNT(*) as count FROM applications GROUP BY status').all(),
        interviewRate: (() => {
          const total = (d.prepare('SELECT COUNT(*) as c FROM applications').get() as { c: number }).c;
          const interviews = (d.prepare("SELECT COUNT(*) as c FROM applications WHERE status IN ('interview_scheduled','offer_received')").get() as { c: number }).c;
          return total > 0 ? Math.round((interviews / total) * 100) : 0;
        })(),
      };
    }
  },

  documents: {
    getAll: (type?: string) => {
      const query = type 
        ? 'SELECT * FROM documents WHERE type = ? ORDER BY created_at DESC'
        : 'SELECT * FROM documents ORDER BY created_at DESC';
      return getDb().prepare(query).all(...(type ? [type] : [])) as Document[];
    },
    
    getById: (id: number) => {
      return getDb().prepare('SELECT * FROM documents WHERE id = ?').get(id) as Document | undefined;
    },
    
    getDefault: (type: string) => {
      return getDb().prepare('SELECT * FROM documents WHERE type = ? AND is_default = 1 LIMIT 1').get(type) as Document | undefined;
    },
    
    create: (doc: Omit<Document, 'id' | 'created_at' | 'updated_at'>) => {
      const d = getDb();
      if (doc.is_default) {
        d.prepare('UPDATE documents SET is_default = 0 WHERE type = ?').run(doc.type);
      }
      const result = d.prepare(`
        INSERT INTO documents (type, name, content_text, file_path, version, is_default)
        VALUES (@type, @name, @content_text, @file_path, @version, @is_default)
      `).run(doc);
      return result.lastInsertRowid as number;
    },
    
    setDefault: (id: number, type: string) => {
      const d = getDb();
      d.prepare('UPDATE documents SET is_default = 0 WHERE type = ?').run(type);
      d.prepare('UPDATE documents SET is_default = 1 WHERE id = ?').run(id);
    }
  },

  emails: {
    getByApplication: (applicationId: number) => {
      return getDb().prepare('SELECT * FROM email_threads WHERE application_id = ? ORDER BY received_at DESC').all(applicationId) as EmailThread[];
    },
    
    create: (email: Omit<EmailThread, 'id' | 'created_at'>) => {
      const result = getDb().prepare(`
        INSERT OR IGNORE INTO email_threads 
          (application_id, gmail_thread_id, gmail_message_id, subject, sender, received_at, snippet, body_text, classified_status, processed)
        VALUES (@application_id, @gmail_thread_id, @gmail_message_id, @subject, @sender, @received_at, @snippet, @body_text, @classified_status, @processed)
      `).run(email);
      return result.lastInsertRowid as number;
    },
    
    getUnprocessed: () => {
      return getDb().prepare('SELECT * FROM email_threads WHERE processed = 0').all() as EmailThread[];
    }
  },

  settings: {
    get: (key: string): string => {
      const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
      return row?.value ?? '';
    },
    
    set: (key: string, value: string) => {
      getDb().prepare("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(key, value);
    },
    
    getAll: () => {
      return getDb().prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
    }
  }
};
