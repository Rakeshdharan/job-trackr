import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';

export async function GET() {
  return NextResponse.json(db.documents.getAll());
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, name, content_text, file_path, is_default } = body;

    if (!type || !name || !content_text) {
      return NextResponse.json({ error: 'type, name, content_text are required' }, { status: 400 });
    }

    // Get next version number
    const existing = db.documents.getAll(type);
    const version = existing.length > 0 ? Math.max(...existing.map(d => d.version)) + 1 : 1;

    const id = db.documents.create({
      type,
      name,
      content_text,
      file_path,
      version,
      is_default: is_default ? 1 : 0,
    });

    return NextResponse.json({ id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
