import { headers } from 'next/headers';
import { signApiRequest } from '@/lib/aeURLOld';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

import { NextRequest, NextResponse } from 'next/server';

const API_NAME = 'aliexpress.trade.ds.order.get';

export const POST = async (req: NextRequest) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { order_id } = body;

    if (!order_id) {
      return NextResponse.json({ error: 'order_id is required' }, { status: 400 });
    }

    const tokens = await prisma.aeAccessToken.findMany({
      orderBy: { id: 'desc' },
      take: 1,
    });

    const ACCESS_TOKEN = tokens[0]?.accessToken;

    if (!ACCESS_TOKEN) {
      return NextResponse.json({ error: 'AliExpress is not connected' }, { status: 404 });
    }

    const TIMESTAMP = Date.now();
    const jsonString = JSON.stringify({ order_id });
    const encodedString = encodeURIComponent(jsonString);

    const BASE_URL = `https://api-sg.aliexpress.com/sync?single_order_query=${encodedString}&method=${API_NAME}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&access_token=${ACCESS_TOKEN}&timestamp=${TIMESTAMP}&sign=`;

    const params = {
      method: API_NAME,
      single_order_query: jsonString,
      access_token: ACCESS_TOKEN,
      timestamp: TIMESTAMP,
    };

    const response = await fetch(BASE_URL + signApiRequest(params), {
      method: 'GET',
      cache: 'no-cache',
      signal: AbortSignal.timeout(8000),
    });

    const data = await response.json();

    if (!response.ok || data.error_response) {
      console.warn('AliExpress order-detail API error:', data.error_response ?? data);
      return NextResponse.json({ error: 'AliExpress order lookup failed', details: data.error_response }, { status: 502 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('AliExpress order-detail exception:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
};
