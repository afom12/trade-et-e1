import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { refreshAeToken, saveAeToken } from '@/lib/ae-token-exchange';

export const GET = async (req: NextRequest) => {
  const origin = req.nextUrl.origin;
  const returnUrl = req.nextUrl.searchParams.get('from');
  const redirectTarget = returnUrl === 'dashboard' ? '/dashboard' : '/';

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id || session.user.role !== 'admin') {
    return NextResponse.redirect(new URL(`${redirectTarget}?ae_error=unauthorized`, origin));
  }

  const tokens = await prisma.aeAccessToken.findMany({
    orderBy: { id: 'desc' },
    take: 1,
  });
  const current = tokens[0];

  if (!current?.refreshToken) {
    return NextResponse.redirect(new URL(`${redirectTarget}?ae_error=no_refresh_token`, origin));
  }

  try {
    const data = await refreshAeToken(current.refreshToken);

    if (!data.access_token) {
      console.error('AliExpress token refresh failed:', data.error_response ?? data);
      return NextResponse.redirect(new URL(`${redirectTarget}?ae_error=refresh_failed`, origin));
    }

    await saveAeToken(current.userId, data, current.code, {
      refreshToken: current.refreshToken,
      havanaId: current.havanaId,
      refreshTokenValidTime: current.refreshTokenValidTime,
      refreshExpiresIn: current.refreshExpiresIn,
      expiresIn: current.expiresIn,
      expireTime: current.expireTime,
    });
    return NextResponse.redirect(new URL(`${redirectTarget}?ae_refreshed=1`, origin));
  } catch (err) {
    console.error('AliExpress refresh-access-token error:', err);
    return NextResponse.redirect(new URL(`${redirectTarget}?ae_error=exception`, origin));
  }
};
