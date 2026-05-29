import { NextRequest, NextResponse } from 'next/server';
import { syncEmails } from '@/lib/email/gmail';

export async function POST() {
  try {
    const result = await syncEmails();
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Email sync error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
