import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';

export async function GET() {
  try {
    const apps = db.applications.getAll();
    return NextResponse.json(apps);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = db.applications.create({
      job_id: body.job_id,
      applied_at: body.applied_at ?? new Date().toISOString(),
      resume_doc_id: body.resume_doc_id,
      cover_letter_doc_id: body.cover_letter_doc_id,
      custom_answers: body.custom_answers ? JSON.stringify(body.custom_answers) : undefined,
      application_url: body.application_url,
      contact_person: body.contact_person,
      contact_email: body.contact_email,
      referral: body.referral,
      status: 'submitted',
      notes: body.notes,
    });
    return NextResponse.json({ id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
