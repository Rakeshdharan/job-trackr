import { withBrowser, extractTextContent, sleep, parsePostedDate, type ScrapedJob } from './base';

export async function scrapeIndeed(keywords: string, location: string, maxJobs: number = 25): Promise<ScrapedJob[]> {
  return withBrowser('indeed', async (browser, context) => {
    const page = await context.newPage();
    const jobs: ScrapedJob[] = [];

    const searchUrl = `https://www.indeed.com/jobs?q=${encodeURIComponent(keywords)}&l=${encodeURIComponent(location)}&sort=date&fromage=7`;
    
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(2000);

    // Get all job cards
    const jobLinks = await page.$$('a[data-jk], .job_seen_beacon a.jcs-JobTitle');
    const processCount = Math.min(jobLinks.length, maxJobs);

    for (let i = 0; i < processCount; i++) {
      try {
        const jobLink = jobLinks[i];
        const href = await jobLink.getAttribute('href');
        const jobUrl = href ? (href.startsWith('http') ? href : `https://www.indeed.com${href}`) : '';
        
        if (!jobUrl) continue;
        
        const detailPage = await context.newPage();
        await detailPage.goto(jobUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await sleep(1000);
        
        const title = await extractTextContent(detailPage, '[data-testid="jobsearch-JobInfoHeader-title"], .jobsearch-JobInfoHeader-title');
        const company = await extractTextContent(detailPage, '[data-testid="inlineHeader-companyName"], .icl-u-lg-mr--sm');
        const location = await extractTextContent(detailPage, '[data-testid="job-location"], .icl-u-xs-mt--xs.icl-u-textColor--secondary');
        const jdText = await extractTextContent(detailPage, '#jobDescriptionText, .jobsearch-jobDescriptionText');
        const salaryText = await extractTextContent(detailPage, '[data-testid="attribute_snippet_testid"], .icl-u-xs-mr--xs');
        
        if (title && company) {
          jobs.push({
            title,
            company,
            location,
            remote: location.toLowerCase().includes('remote'),
            url: jobUrl,
            jd_text: jdText,
            salary_range: salaryText || undefined,
            source: 'indeed',
          });
        }
        
        await detailPage.close();
      } catch (err) {
        console.error('Indeed job extraction error:', err);
      }
    }

    await page.close();
    return jobs;
  });
}

export async function scrapeStepStone(keywords: string, location: string, maxJobs: number = 25): Promise<ScrapedJob[]> {
  return withBrowser('stepstone', async (browser, context) => {
    const page = await context.newPage();
    const jobs: ScrapedJob[] = [];

    // StepStone URL (German job board)
    const searchUrl = `https://www.stepstone.de/jobs/${encodeURIComponent(keywords.replace(/\s+/g, '-'))}/in-${encodeURIComponent(location)}?q=${encodeURIComponent(keywords)}&where=${encodeURIComponent(location)}&sort=2`;
    
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(2000);
    
    // Accept cookies if shown
    const cookieBtn = await page.$('[data-at="cookie-consent-button-accept-all"], #ccmgt_explicit_accept');
    if (cookieBtn) await cookieBtn.click();
    await sleep(500);

    const jobCards = await page.$$('article[data-at="job-item"], article.sc-pNWdM');
    const processCount = Math.min(jobCards.length, maxJobs);

    for (let i = 0; i < processCount; i++) {
      try {
        const card = jobCards[i];
        const link = await card.$('a[data-at="job-item-title"], h2 a');
        const href = await link?.getAttribute('href');
        const jobUrl = href ? (href.startsWith('http') ? href : `https://www.stepstone.de${href}`) : '';
        
        if (!jobUrl) continue;
        
        const detailPage = await context.newPage();
        await detailPage.goto(jobUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await sleep(1000);
        
        const title = await extractTextContent(detailPage, 'h1[data-at="header-job-title"], .listing-content h1');
        const company = await extractTextContent(detailPage, '[data-at="header-company-name"], .listing-content__company-name');
        const location = await extractTextContent(detailPage, '[data-at="job-header-location"], .listing-content__location');
        const jdText = await extractTextContent(detailPage, '[data-at="job-ad-content"], .listing-content__description');
        const salaryText = await extractTextContent(detailPage, '[data-at="job-salary"], .listing-content__salary');
        const postedText = await extractTextContent(detailPage, '[data-at="job-ad-date"], time');
        
        if (title && company) {
          jobs.push({
            title,
            company,
            location,
            remote: location.toLowerCase().includes('remote') || jdText.toLowerCase().includes('remote'),
            url: jobUrl,
            jd_text: jdText,
            salary_range: salaryText || undefined,
            posted_at: parsePostedDate(postedText),
            source: 'stepstone',
          });
        }
        
        await detailPage.close();
      } catch (err) {
        console.error('StepStone job extraction error:', err);
      }
    }

    await page.close();
    return jobs;
  });
}
