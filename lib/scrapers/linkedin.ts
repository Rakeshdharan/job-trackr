import { withBrowser, extractTextContent, sleep, parsePostedDate, type ScrapedJob } from './base';

export async function scrapeLinkedIn(keywords: string, location: string, maxJobs: number = 25): Promise<ScrapedJob[]> {
  return withBrowser('linkedin', async (browser, context) => {
    const page = await context.newPage();
    const jobs: ScrapedJob[] = [];

    const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(keywords)}&location=${encodeURIComponent(location)}&f_TPR=r604800&sortBy=DD`;
    
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(2000);
    
    // Check if logged in
    const isLoggedIn = await page.$('.global-nav__me') !== null || await page.$('.jobs-search-results') !== null;
    
    if (!isLoggedIn) {
      // Navigate to login
      await page.goto('https://www.linkedin.com/login', { waitUntil: 'domcontentloaded' });
      console.log('LinkedIn: Please log in to your account in the browser window...');
      
      // Wait for user to log in (up to 3 minutes)
      await page.waitForSelector('.global-nav__me, .feed-identity-module', { timeout: 180000 });
      console.log('LinkedIn: Login detected, continuing...');
      
      await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await sleep(2000);
    }

    // Wait for job cards
    await page.waitForSelector('[data-job-id], .jobs-search-results__list-item', { timeout: 15000 }).catch(() => {});
    
    const jobCards = await page.$$('[data-job-id]');
    const processCount = Math.min(jobCards.length, maxJobs);
    
    for (let i = 0; i < processCount; i++) {
      try {
        await jobCards[i].click();
        await sleep(1500);
        
        const title = await extractTextContent(page, '.job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title');
        const company = await extractTextContent(page, '.job-details-jobs-unified-top-card__company-name, .jobs-unified-top-card__company-name');
        const location = await extractTextContent(page, '.job-details-jobs-unified-top-card__bullet, .jobs-unified-top-card__bullet');
        const jdText = await extractTextContent(page, '.jobs-description-content__text, .job-details-about-the-job-module__description');
        const postedText = await extractTextContent(page, '.job-details-jobs-unified-top-card__primary-description-container, .jobs-unified-top-card__posted-date');
        const jobUrl = page.url();
        
        if (title && company) {
          jobs.push({
            title,
            company,
            location: location.split('·')[0].trim(),
            remote: location.toLowerCase().includes('remote'),
            url: jobUrl,
            jd_text: jdText,
            posted_at: parsePostedDate(postedText),
            source: 'linkedin',
          });
        }
      } catch (err) {
        console.error('LinkedIn job extraction error:', err);
      }
    }

    await page.close();
    return jobs;
  });
}
