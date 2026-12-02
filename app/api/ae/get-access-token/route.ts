import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { exchangeAeCodeForToken } from '@/lib/ae-token-exchange';

/**
 * Manual/debug endpoint for exchanging an AliExpress OAuth `code` without
 * persisting it. The live connect flow (`/api/ae/callback`) exchanges and
 * saves the token in one step; this route exists for admins to inspect the
 * raw AliExpress response when diagnosing a failed connection.
 */
export const GET = async (req: NextRequest) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const code = req.nextUrl.searchParams.get('code');
  if (!code) {
    return NextResponse.json({ error: 'Missing code parameter' }, { status: 400 });
  }

  try {
    const data = await exchangeAeCodeForToken(code);
    return NextResponse.json(data);
  } catch (err) {
    console.error('AliExpress get-access-token error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
};
