import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { exchangeAeCodeForToken, saveAeToken } from '@/lib/ae-token-exchange';

export const GET = async (req: NextRequest) => {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get('code');

  if (!code) {
    return NextResponse.redirect(new URL('/dashboard?ae_error=missing_code', origin));
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id || session.user.role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard?ae_error=unauthorized', origin));
  }

  try {
    const data = await exchangeAeCodeForToken(code);

    if (!data.access_token) {
      console.error('AliExpress token exchange failed:', data.error_response ?? data);
      return NextResponse.redirect(new URL('/dashboard?ae_error=exchange_failed', origin));
    }

    await saveAeToken(session.user.id, data, code);
    return NextResponse.redirect(new URL('/dashboard?ae_connected=1', origin));
  } catch (err) {
    console.error('AliExpress callback error:', err);
    return NextResponse.redirect(new URL('/dashboard?ae_error=exception', origin));
  }
};
