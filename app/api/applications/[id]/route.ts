import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const body = await request.json();
    
    if (body.status) {
      db.applications.updateStatus(id, body.status, 'user', body.note);
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const app = db.applications.getById(id);
    if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    
    const emails = db.emails.getByApplication(id);
    return NextResponse.json({ ...app, emails });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
