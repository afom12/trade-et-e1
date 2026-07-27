import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { buildAeAuthorizeUrl } from '@/lib/ae-oauth';

export const GET = async (req: NextRequest) => {
  const origin = req.nextUrl.origin;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id || session.user.role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard?ae_error=unauthorized', origin));
  }

  try {
    return NextResponse.redirect(buildAeAuthorizeUrl(origin));
  } catch (err) {
    console.error('AliExpress authorize URL error:', err);
    return NextResponse.redirect(new URL('/dashboard?ae_error=configuration', origin));
  }
};
