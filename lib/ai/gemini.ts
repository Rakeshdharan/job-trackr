import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from '@/lib/db/client';

export interface JDScoreResult {
  score: number;           // 0-100
  recommendation: 'apply' | 'tailor' | 'skip';
  strengths: string[];
  gaps: string[];
  missingKeywords: string[];
  matchingKeywords: string[];
  summary: string;
}

function getGeminiClient() {
  const apiKey = db.settings.get('gemini_api_key');
  if (!apiKey) throw new Error('Gemini API key not configured. Go to Settings to add it.');
  return new GoogleGenerativeAI(apiKey);
}

export async function scoreJobMatch(
  resumeText: string,
  jobDescription: string,
  jobTitle: string,
  company: string
): Promise<JDScoreResult> {
  const genAI = getGeminiClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are an expert HR recruiter and career coach. Analyze how well this resume matches the job description.

JOB: ${jobTitle} at ${company}

JOB DESCRIPTION:
${jobDescription.slice(0, 4000)}

RESUME:
${resumeText.slice(0, 4000)}

Respond ONLY with a valid JSON object (no markdown, no code blocks):
{
  "score": <number 0-100>,
  "recommendation": <"apply"|"tailor"|"skip">,
  "strengths": [<3-5 specific matching strengths>],
  "gaps": [<2-4 specific gaps or missing requirements>],
  "missingKeywords": [<important keywords from JD missing in resume>],
  "matchingKeywords": [<key skills/keywords that match well>],
  "summary": "<2-3 sentence summary of fit>"
}

Scoring guide:
- 80-100: Excellent fit, apply immediately
- 60-79: Good fit, minor tailoring suggested  
- 40-59: Partial fit, significant tailoring needed
- 0-39: Poor fit, skip or major rework required`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  
  // Parse JSON response
  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned) as JDScoreResult;
  } catch {
    // Fallback if parsing fails
    return {
      score: 50,
      recommendation: 'tailor',
      strengths: ['Unable to fully analyze'],
      gaps: ['Please review manually'],
      missingKeywords: [],
      matchingKeywords: [],
      summary: 'AI scoring encountered an issue. Please review manually.'
    };
  }
}

export async function classifyEmail(subject: string, body: string, company: string): Promise<{
  status: string;
  confidence: number;
  summary: string;
}> {
  const genAI = getGeminiClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `Classify this job application email from ${company}.

Subject: ${subject}
Body: ${body.slice(0, 2000)}

Respond ONLY with valid JSON:
{
  "status": <"applied_confirmed"|"under_review"|"interview_scheduled"|"offer_received"|"rejected"|"withdrawn"|"other">,
  "confidence": <0.0-1.0>,
  "summary": "<1 sentence description>"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim().replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(text);
  } catch {
    return { status: 'other', confidence: 0, summary: 'Could not classify email' };
  }
}

export async function suggestTailoring(
  resumeText: string,
  jobDescription: string,
  jobTitle: string
): Promise<{ suggestions: string[]; tailoredSummary: string }> {
  const genAI = getGeminiClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are a professional resume writer. Suggest specific improvements to tailor this resume for the job.

JOB: ${jobTitle}
JOB DESCRIPTION: ${jobDescription.slice(0, 3000)}
RESUME: ${resumeText.slice(0, 3000)}

Respond ONLY with valid JSON:
{
  "suggestions": [<5-7 specific, actionable suggestions>],
  "tailoredSummary": "<A rewritten 3-4 sentence professional summary tailored to this role>"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim().replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(text);
  } catch {
    return { suggestions: ['Review the job description manually and align your keywords'], tailoredSummary: '' };
  }
}

export async function generateCoverLetter(
  resumeText: string,
  jobDescription: string,
  jobTitle: string,
  company: string,
  userName: string = 'Applicant'
): Promise<string> {
  const genAI = getGeminiClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `Write a compelling, professional cover letter for ${userName} applying to ${jobTitle} at ${company}.

RESUME: ${resumeText.slice(0, 2500)}
JOB DESCRIPTION: ${jobDescription.slice(0, 2500)}

Requirements:
- 3-4 paragraphs, professional tone
- Highlight 2-3 specific skills matching the JD
- Show enthusiasm for the company/role
- End with a call to action
- Do NOT use generic phrases like "I am writing to express my interest"
- Return ONLY the letter text, no subject line`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}
