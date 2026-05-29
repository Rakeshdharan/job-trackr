import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';

export async function GET() {
  const settings = db.settings.getAll();
  // Mask sensitive values
  const masked = settings.map(s => ({
    key: s.key,
    value: ['gmail_client_secret', 'gmail_refresh_token', 'gmail_access_token', 'gemini_api_key'].includes(s.key)
      ? (s.value ? '••••••••' : '')
      : s.value,
    isSet: s.value.length > 0,
  }));
  return NextResponse.json(masked);
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    for (const [key, value] of Object.entries(body)) {
      db.settings.set(key, String(value));
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
