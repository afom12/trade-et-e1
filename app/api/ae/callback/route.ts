import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (req: NextRequest) => {
  const query = req.nextUrl.searchParams;
  const code = query.get('code');

  const response = await fetch(
    `${process.env.NEXT_BASE_URL}/api/ae/get-access-token?code=${code}`,
    {
      headers: {
        'x-api-key': process.env.API_KEY!,
      },
      cache: 'no-cache',
    }
  );

  const data = await response.json();

  if (data.access_token) {
    await prisma.aeAccessToken.create({
      data: {
        userId: data.user_id,
        refreshTokenValidTime: data.refresh_token_valid_time,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        havanaId: data.havana_id,
        refreshExpiresIn: String(data.refresh_expires_in),
        expiresIn: String(data.expires_in),
        expireTime: String(data.expire_time),
        code: code!,
      },
    });
  }
  return NextResponse.redirect(new URL(process.env.NEXT_BASE_URL!));
};
