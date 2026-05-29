import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';

export async function GET() {
  return NextResponse.json(db.jobs.getAll());
}
