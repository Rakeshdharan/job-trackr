import { NextRequest, NextResponse } from 'next/server';
import { discoverJobs } from '@/lib/scrapers/orchestrator';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { keywords, location, boards = ['linkedin', 'indeed', 'xing', 'stepstone'] } = body;

    if (!keywords) {
      return NextResponse.json({ error: 'keywords is required' }, { status: 400 });
    }

    const result = await discoverJobs({
      keywords,
      location: location ?? '',
      boards,
      maxPerBoard: 20,
      scoreAgainstResume: true,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Job discovery error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
