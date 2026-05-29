# JobTrackr — AI-Powered Job Application Tracker

A full-stack, locally-run job application tracker with AI scoring, email sync, and multi-board job discovery.

## Quick Start

```bash
# Use Node.js 22 (required for better-sqlite3)
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"

# Start development server
npm run dev

# Open in browser
open http://localhost:3000
```

## Features

- **📊 Dashboard** — Kanban-style pipeline overview with stats
- **🔍 Job Discovery** — Scrape LinkedIn, Indeed, Xing, StepStone via Playwright
- **🤖 AI Match Scoring** — Gemini scores each job against your resume (0-100%)
- **📄 Document Vault** — Version your resumes and cover letters, track what you submitted
- **💬 Q&A Tracking** — Save custom application questions and your answers
- **✉️ Email Sync** — Gmail OAuth2 reads your inbox, AI classifies emails, status auto-updates
- **📅 Timeline** — Full audit trail of every status change
- **⚙️ Settings** — Configure all credentials in-app

## First-Time Setup

### 1. Add Your Gemini API Key
1. Go to [ai.google.dev](https://ai.google.dev) → Get API Key (free)
2. Open **Settings** in the app → paste your key

### 2. Upload Your Resume
1. Go to **Documents** → Add Document → select "Resume"
2. Paste your full resume text
3. Check "Set as default" — this is used for AI scoring

### 3. Connect Gmail
1. Create a Google Cloud project at [console.cloud.google.com](https://console.cloud.google.com)
2. Enable the Gmail API
3. Create OAuth2 credentials (Desktop app type)
4. Add `http://localhost:3000` as authorized redirect URI
5. Enter Client ID + Secret in **Settings** → Save → click **Connect Gmail**

### 4. Connect Job Boards
1. Go to **Job Discovery** → select boards → enter keywords + location
2. Click **Start Discovery** — Playwright opens a browser for any board needing login
3. Log in once — sessions are saved automatically for future runs

## Daily Workflow

```
Morning: App auto-discovers new jobs at configured sync hour
         ↓
Review matches in Job Discovery (sorted by AI score)
         ↓
Apply to high-scoring jobs → Log application with resume/CL used
         ↓
App syncs Gmail → detects "Thank you", "Interview invitation", etc.
         ↓
Status updates automatically on your Kanban board
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 15 (App Router) |
| Database | SQLite (better-sqlite3, local) |
| AI | Google Gemini 1.5 Flash |
| Job Scraping | Playwright (Chromium) |
| Email | Gmail API + OAuth2 |
| Styling | Vanilla CSS (dark mode) |

## Data Privacy

All data is stored locally in `data/tracker.db`. Nothing is sent to any cloud service except:
- Gemini API (for AI scoring — only job descriptions and resume text)  
- Gmail API (read-only access to your inbox)
