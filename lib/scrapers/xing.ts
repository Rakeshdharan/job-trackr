import { withBrowser, extractTextContent, sleep, parsePostedDate, type ScrapedJob } from './base';

export async function scrapeXing(keywords: string, location: string, maxJobs: number = 25): Promise<ScrapedJob[]> {
  return withBrowser('xing', async (browser, context) => {
    const page = await context.newPage();
    const jobs: ScrapedJob[] = [];

    const searchUrl = `https://www.xing.com/jobs/search?keywords=${encodeURIComponent(keywords)}&location=${encodeURIComponent(location)}&sort=date`;
    
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(2000);
    
    // Check if logged in
    const isLoggedIn = await page.$('[data-testid="jobs-search-results"]') !== null || 
                       await page.$('.jobs-listing') !== null;
    
    if (!isLoggedIn && page.url().includes('/login')) {
      console.log('Xing: Please log in to your account in the browser window...');
      await page.waitForURL(/xing\.com\/jobs/, { timeout: 180000 });
      console.log('Xing: Login detected, navigating to search...');
      await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await sleep(2000);
    }

    // Accept cookies
    const cookieBtn = await page.$('[data-testid="cookie-consent-accept-all-button"], #consent-overlay-accept-all');
    if (cookieBtn) await cookieBtn.click();
    await sleep(500);

    const jobCards = await page.$$('[data-testid="job-listing-item"], .job-listing-item');
    const processCount = Math.min(jobCards.length, maxJobs);

    for (let i = 0; i < processCount; i++) {
      try {
        const card = jobCards[i];
        const link = await card.$('a[href*="/jobs/"]');
        const href = await link?.getAttribute('href');
        const jobUrl = href ? (href.startsWith('http') ? href : `https://www.xing.com${href}`) : '';
        
        if (!jobUrl) continue;
        
        const detailPage = await context.newPage();
        await detailPage.goto(jobUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await sleep(1000);
        
        const title = await extractTextContent(detailPage, '[data-testid="job-title"], h1.job-description__title');
        const company = await extractTextContent(detailPage, '[data-testid="company-name"], .job-description__company-name');
        const location = await extractTextContent(detailPage, '[data-testid="job-location"], .job-description__location');
        const jdText = await extractTextContent(detailPage, '[data-testid="job-description-detail"], .description-module');
        const salaryText = await extractTextContent(detailPage, '[data-testid="salary-range"]');
        const postedText = await extractTextContent(detailPage, '[data-testid="publish-date"]');
        
        if (title && company) {
          jobs.push({
            title,
            company,
            location,
            remote: jdText.toLowerCase().includes('remote') || location.toLowerCase().includes('remote'),
            url: jobUrl,
            jd_text: jdText,
            salary_range: salaryText || undefined,
            posted_at: parsePostedDate(postedText),
            source: 'xing',
          });
        }
        
        await detailPage.close();
      } catch (err) {
        console.error('Xing job extraction error:', err);
      }
    }

    await page.close();
    return jobs;
  });
}
