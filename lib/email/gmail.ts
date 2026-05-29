/**
 * Gmail OAuth2 integration
 * Uses Google Gmail API to read job-related emails
 */
import { google } from 'googleapis';
import { db } from '@/lib/db/client';
import { classifyEmail } from '@/lib/ai/gemini';

const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];
const REDIRECT_URI = 'http://localhost:3000/api/auth/gmail/callback';

export function getOAuth2Client() {
  const clientId = db.settings.get('gmail_client_id');
  const clientSecret = db.settings.get('gmail_client_secret');
  
  if (!clientId || !clientSecret) {
    throw new Error('Gmail credentials not configured. Go to Settings.');
  }
  
  return new google.auth.OAuth2(clientId, clientSecret, REDIRECT_URI);
}

export function getAuthUrl(): string {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
}

export async function exchangeCode(code: string): Promise<void> {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  
  if (tokens.refresh_token) {
    db.settings.set('gmail_refresh_token', tokens.refresh_token);
  }
  if (tokens.access_token) {
    db.settings.set('gmail_access_token', tokens.access_token);
  }
}

export function getGmailClient() {
  const oauth2Client = getOAuth2Client();
  const refreshToken = db.settings.get('gmail_refresh_token');
  
  if (!refreshToken) {
    throw new Error('Gmail not connected. Go to Settings to connect Gmail.');
  }
  
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.gmail({ version: 'v1', auth: oauth2Client });
}

// Job-related email search query
const JOB_EMAIL_QUERY = [
  'subject:(application OR interview OR offer OR hired OR rejected OR "thank you for applying" OR "next steps" OR assessment OR "coding challenge" OR "take-home" OR "background check")',
  'newer_than:90d',
].join(' ');

interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  body: string;
}

async function extractMessageData(gmail: ReturnType<typeof getGmailClient>, messageId: string): Promise<GmailMessage | null> {
  try {
    const msg = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full',
    });
    
    const headers = msg.data.payload?.headers ?? [];
    const subject = headers.find(h => h.name?.toLowerCase() === 'subject')?.value ?? '';
    const from = headers.find(h => h.name?.toLowerCase() === 'from')?.value ?? '';
    const date = headers.find(h => h.name?.toLowerCase() === 'date')?.value ?? '';
    
    // Extract body text
    let body = '';
    const parts = msg.data.payload?.parts ?? [];
    if (parts.length > 0) {
      for (const part of parts) {
        if (part.mimeType === 'text/plain' && part.body?.data) {
          body = Buffer.from(part.body.data, 'base64').toString('utf-8');
          break;
        }
      }
    } else if (msg.data.payload?.body?.data) {
      body = Buffer.from(msg.data.payload.body.data, 'base64').toString('utf-8');
    }
    
    return {
      id: messageId,
      threadId: msg.data.threadId ?? '',
      subject,
      from,
      date,
      snippet: msg.data.snippet ?? '',
      body: body.slice(0, 3000),
    };
  } catch {
    return null;
  }
}

function extractCompanyFromEmail(from: string): string {
  // Extract domain from email address
  const match = from.match(/@([^>]+)/);
  if (match) {
    const domain = match[1].split('.').slice(-2)[0];
    return domain.charAt(0).toUpperCase() + domain.slice(1);
  }
  return '';
}

function findApplicationByCompany(company: string): number | null {
  try {
    // Dynamic import to avoid circular deps
    const { getDb } = require('@/lib/db/client');
    const d = getDb();
    const app = d.prepare(`
      SELECT a.id FROM applications a 
      JOIN jobs j ON a.job_id = j.id 
      WHERE j.company LIKE ? 
      ORDER BY a.applied_at DESC LIMIT 1
    `).get(`%${company}%`) as { id: number } | undefined;
    return app?.id ?? null;
  } catch {
    return null;
  }
}

export async function syncEmails(): Promise<{ processed: number; updated: number; errors: string[] }> {
  const gmail = getGmailClient();
  const errors: string[] = [];
  let processed = 0;
  let updated = 0;
  
  try {
    // Search for job-related emails
    const listResult = await gmail.users.messages.list({
      userId: 'me',
      q: JOB_EMAIL_QUERY,
      maxResults: 50,
    });
    
    const messages = listResult.data.messages ?? [];
    
    for (const msg of messages) {
      if (!msg.id) continue;
      
      try {
        const data = await extractMessageData(gmail, msg.id);
        if (!data) continue;
        
        const company = extractCompanyFromEmail(data.from);
        const appId = findApplicationByCompany(company);
        
        // Classify email with AI
        const classification = await classifyEmail(data.subject, data.body, company);
        
        // Save email thread
        db.emails.create({
          application_id: appId ?? undefined,
          gmail_thread_id: data.threadId,
          gmail_message_id: data.id,
          subject: data.subject,
          sender: data.from,
          received_at: data.date,
          snippet: data.snippet,
          body_text: data.body,
          classified_status: classification.status,
          processed: 0,
        });
        
        // Update application status if confident
        if (appId && classification.confidence > 0.7 && classification.status !== 'other') {
          const statusMap: Record<string, string> = {
            applied_confirmed: 'submitted',
            under_review: 'under_review',
            interview_scheduled: 'interview_scheduled',
            offer_received: 'offer_received',
            rejected: 'rejected',
            withdrawn: 'withdrawn',
          };
          
          const newStatus = statusMap[classification.status];
          if (newStatus) {
            db.applications.updateStatus(appId, newStatus, 'email_sync', data.subject);
            updated++;
          }
        }
        
        processed++;
      } catch (err) {
        errors.push(`Failed to process message ${msg.id}: ${err}`);
      }
    }
  } catch (err) {
    errors.push(`Gmail sync failed: ${err}`);
  }
  
  return { processed, updated, errors };
}
