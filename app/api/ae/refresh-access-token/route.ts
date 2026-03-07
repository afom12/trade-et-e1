import { signApiRequest } from '@/lib/aeURL';
import prisma from '@/lib/prisma';

import { NextRequest, NextResponse } from 'next/server';

const TIMESTAMP = Date.now();
const APP_KEY = process.env.ALIEXPRESS_APP_KEY!;
const API_NAME = '/auth/token/refresh';

export const GET = async (req: NextRequest) => {
  const query = req.nextUrl.searchParams;
  const return_URL = query.get('from');

  const tokens = await prisma.aeAccessToken.findMany({
    orderBy: { id: 'desc' },
    take: 1,
  });

  const refresh_token = tokens[0]?.refreshToken;

  if (!refresh_token) {
    return NextResponse.json({ error: 'Refresh token not found' }, { status: 404 });
  }

  const BASE_URL = `https://api-sg.aliexpress.com/rest${API_NAME}?refresh_token=${refresh_token}&app_key=${APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

  const params = {
    refresh_token,
    timestamp: TIMESTAMP,
  };

  const response = await fetch(BASE_URL + signApiRequest(params, API_NAME), {
    method: 'GET',
    cache: 'no-cache',
  });

  const data = await response.json();

  if (data.access_token) {
    await prisma.aeAccessToken.create({
      data: {
        userId: tokens[0].userId,
        refreshTokenValidTime: String(data.refresh_token_valid_time),
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        havanaId: data.havana_id,
        refreshExpiresIn: String(data.refresh_expires_in),
        expiresIn: String(data.expires_in),
        expireTime: String(data.expire_time),
        code: tokens[0].code,
      },
    });
  }

  if (return_URL === 'dashboard') {
    return NextResponse.redirect(
      new URL(`${process.env.NEXT_BASE_URL}/dashboard`)
    );
  }

  return NextResponse.redirect(new URL(`${process.env.NEXT_BASE_URL}/`));
};
