import { signApiRequest } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

const TIMESTAMP = Date.now();
const API_NAME = 'aliexpress.logistics.buyer.freight.get';

export const POST = async (req: NextRequest) => {
  const body = await req.text();
  const { product_id, sku_id, product_num } = JSON.parse(body);

  const tokens = await prisma.aeAccessToken.findMany({
    orderBy: { id: 'desc' },
    take: 1,
  });

  const ACCESS_TOKEN = tokens[0]?.accessToken;

  if (!ACCESS_TOKEN) {
    return NextResponse.json({ error: 'Access token not found' }, { status: 404 });
  }

  const aeopFreightCalculateForBuyerDTO = {
    product_id,
    product_num: parseInt(product_num),
    sku_id,
    country_code: 'ET',
  };

  const jsonString = JSON.stringify(aeopFreightCalculateForBuyerDTO);
  const encodedString = encodeURIComponent(jsonString);

  const BASE_URL = `https://api-sg.aliexpress.com/sync?aeopFreightCalculateForBuyerDTO=${encodedString}&method=${API_NAME}&app_key=503202&sign_method=sha256&access_token=${ACCESS_TOKEN}&timestamp=${TIMESTAMP}&sign=`;

  const params = {
    method: API_NAME,
    aeopFreightCalculateForBuyerDTO: JSON.stringify(
      aeopFreightCalculateForBuyerDTO
    ),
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
