import { signApiRequest } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';

import { NextRequest, NextResponse } from 'next/server';

const TIMESTAMP = Date.now();
const API_NAME = 'aliexpress.trade.ds.order.get';

export const POST = async (req: NextRequest) => {
  const body = await req.text();

  const { order_id } = JSON.parse(body);

  const tokens = await prisma.aeAccessToken.findMany({
    orderBy: { id: 'desc' },
    take: 1,
  });

  const ACCESS_TOKEN = tokens[0]?.accessToken;

  if (!ACCESS_TOKEN) {
    return NextResponse.json({ error: 'Access token not found' }, { status: 404 });
  }

  const jsonString = JSON.stringify({ order_id });
  const encodedString = encodeURIComponent(jsonString);

  const BASE_URL = `https://api-sg.aliexpress.com/sync?single_order_query=${encodedString}&method=${API_NAME}&app_key=503202&sign_method=sha256&access_token=${ACCESS_TOKEN}&timestamp=${TIMESTAMP}&sign=`;

  const params = {
    method: API_NAME,
    single_order_query: JSON.stringify({ order_id }),
    access_token: ACCESS_TOKEN,
    timestamp: TIMESTAMP,
  };

  const response = await fetch(BASE_URL + signApiRequest(params), {
    method: 'GET',
    cache: 'no-cache',
  });

  console.log(BASE_URL + signApiRequest(params));
  const data = await response.json();

  return NextResponse.json(data);
};
