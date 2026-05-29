import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { scoreJobMatch } from '@/lib/ai/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resumeText, jobDescription, jobTitle, company } = body;

    if (!resumeText || !jobDescription) {
      return NextResponse.json({ error: 'resumeText and jobDescription are required' }, { status: 400 });
    }

    const result = await scoreJobMatch(resumeText, jobDescription, jobTitle ?? '', company ?? '');
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Scoring error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
