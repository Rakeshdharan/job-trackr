/**
 * Base Playwright scraper infrastructure
 * Handles browser lifecycle, session persistence, and anti-detection
 */
import path from 'path';
import fs from 'fs';

const SESSIONS_DIR = path.join(process.cwd(), 'data', 'sessions');

if (!fs.existsSync(SESSIONS_DIR)) {
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

export interface ScrapedJob {
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  jd_text: string;
  salary_range?: string;
  posted_at?: string;
  source: 'linkedin' | 'indeed' | 'xing' | 'stepstone';
}

export async function withBrowser<T>(
  source: string,
  fn: (browser: import('playwright').Browser, context: import('playwright').BrowserContext) => Promise<T>
): Promise<T> {
  const { chromium } = await import('playwright');
  
  const sessionPath = path.join(SESSIONS_DIR, `${source}-session.json`);
  const hasSession = fs.existsSync(sessionPath);
  
  const browser = await chromium.launch({
    headless: !hasSession, // Show browser UI when logging in for first time
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox',
    ],
  });
  
  const context = await browser.newContext({
    storageState: hasSession ? sessionPath : undefined,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 },
  });
  
  try {
    const result = await fn(browser, context);
    
    // Save session after successful run
    await context.storageState({ path: sessionPath });
    
    return result;
  } finally {
    await context.close();
    await browser.close();
  }
}

export async function extractTextContent(page: import('playwright').Page, selector: string): Promise<string> {
  try {
    const el = await page.$(selector);
    if (!el) return '';
    return (await el.innerText()).trim();
  } catch {
    return '';
  }
}

export async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function parsePostedDate(text: string): string | undefined {
  const now = new Date();
  const match = text.match(/(\d+)\s*(day|week|month|hour)/i);
  if (match) {
    const num = parseInt(match[1]);
    const unit = match[2].toLowerCase();
    if (unit.includes('hour')) now.setHours(now.getHours() - num);
    else if (unit.includes('day')) now.setDate(now.getDate() - num);
    else if (unit.includes('week')) now.setDate(now.getDate() - num * 7);
    else if (unit.includes('month')) now.setMonth(now.getMonth() - num);
    return now.toISOString().split('T')[0];
  }
  return undefined;
}
