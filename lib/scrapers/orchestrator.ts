/**
 * Job discovery orchestrator
 * Runs all scrapers, scores jobs against resume, stores in DB
 */
import { db } from '@/lib/db/client';
import { scoreJobMatch } from '@/lib/ai/gemini';
import { scrapeLinkedIn } from './linkedin';
import { scrapeIndeed, scrapeStepStone } from './indeed-stepstone';
import { scrapeXing } from './xing';
import type { ScrapedJob } from './base';

export interface DiscoveryOptions {
  keywords: string;
  location: string;
  boards: ('linkedin' | 'indeed' | 'xing' | 'stepstone')[];
  maxPerBoard?: number;
  scoreAgainstResume?: boolean;
}

export interface DiscoveryResult {
  total: number;
  new: number;
  scored: number;
  errors: string[];
  jobs: Array<{ title: string; company: string; score?: number }>;
}

async function scrapeBoard(
  board: string,
  keywords: string,
  location: string,
  maxJobs: number
): Promise<{ jobs: ScrapedJob[]; error?: string }> {
  try {
    switch (board) {
      case 'linkedin': return { jobs: await scrapeLinkedIn(keywords, location, maxJobs) };
      case 'indeed': return { jobs: await scrapeIndeed(keywords, location, maxJobs) };
      case 'stepstone': return { jobs: await scrapeStepStone(keywords, location, maxJobs) };
      case 'xing': return { jobs: await scrapeXing(keywords, location, maxJobs) };
      default: return { jobs: [] };
    }
  } catch (err) {
    return { jobs: [], error: `${board}: ${err}` };
  }
}

export async function discoverJobs(options: DiscoveryOptions): Promise<DiscoveryResult> {
  const {
    keywords,
    location,
    boards,
    maxPerBoard = 20,
    scoreAgainstResume = true,
  } = options;

  const errors: string[] = [];
  const allJobs: ScrapedJob[] = [];

  // Scrape all boards (sequentially to avoid browser conflicts)
  for (const board of boards) {
    console.log(`Scraping ${board}...`);
    const { jobs, error } = await scrapeBoard(board, keywords, location, maxPerBoard);
    if (error) errors.push(error);
    allJobs.push(...jobs);
    console.log(`${board}: found ${jobs.length} jobs`);
  }

  // Get default resume for scoring
  const defaultResume = db.documents.getDefault('resume');
  const minScore = parseFloat(db.settings.get('min_match_score') || '60');

  let newCount = 0;
  let scoredCount = 0;
  const resultJobs: Array<{ title: string; company: string; score?: number }> = [];

  for (const job of allJobs) {
    // Score against resume if available
    let matchScore: number | undefined;
    let matchBreakdown: string | undefined;

    if (scoreAgainstResume && defaultResume && job.jd_text) {
      try {
        const result = await scoreJobMatch(
          defaultResume.content_text,
          job.jd_text,
          job.title,
          job.company
        );
        matchScore = result.score;
        matchBreakdown = JSON.stringify(result);
        scoredCount++;
      } catch (err) {
        console.error(`Scoring failed for ${job.title} at ${job.company}:`, err);
      }
    }

    // Store in DB (skip if score too low and we have a resume)
    if (defaultResume && matchScore !== undefined && matchScore < minScore) {
      resultJobs.push({ title: job.title, company: job.company, score: matchScore });
      continue; // Skip low-scoring jobs
    }

    const jobId = db.jobs.create({
      title: job.title,
      company: job.company,
      location: job.location,
      remote: job.remote ? 1 : 0,
      source: job.source,
      url: job.url,
      jd_text: job.jd_text,
      salary_range: job.salary_range,
      posted_at: job.posted_at,
      match_score: matchScore,
      match_breakdown: matchBreakdown,
      status: 'discovered',
      is_archived: 0,
      notes: null,
    });

    if (jobId > 0) newCount++;
    resultJobs.push({ title: job.title, company: job.company, score: matchScore });
  }

  return {
    total: allJobs.length,
    new: newCount,
    scored: scoredCount,
    errors,
    jobs: resultJobs,
  };
}
