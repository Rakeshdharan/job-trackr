import { NextRequest, NextResponse } from 'next/server';
import { exchangeCode } from '@/lib/email/gmail';

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get('code');
    if (!code) {
      return NextResponse.redirect(new URL('/settings?error=no_code', request.url));
    }
    
    await exchangeCode(code);
    return NextResponse.redirect(new URL('/settings?gmail=connected', request.url));
  } catch (err: any) {
    console.error('Gmail OAuth callback error:', err);
    return NextResponse.redirect(new URL(`/settings?error=${encodeURIComponent(err.message)}`, request.url));
  }
}
