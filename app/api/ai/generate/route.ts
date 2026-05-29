import { NextRequest, NextResponse } from 'next/server';
import { generateCoverLetter, suggestTailoring } from '@/lib/ai/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, resumeText, jobDescription, jobTitle, company, userName } = body;

    if (type === 'cover_letter') {
      const text = await generateCoverLetter(resumeText, jobDescription, jobTitle, company, userName);
      return NextResponse.json({ text });
    } else if (type === 'tailoring') {
      const result = await suggestTailoring(resumeText, jobDescription, jobTitle);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
