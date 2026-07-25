import { signApiRequest } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';
import { getCachedResponse, setCachedResponse } from '@/lib/ae-response-cache';
import { getMockCategories } from '@/lib/ae-mock-catalog';
import { NextResponse } from 'next/server';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // Categories change rarely; cache for hours.
const CACHE_KEY = 'categories';

function mockCategoriesResponse() {
  return {
    aliexpress_ds_category_get_response: {
      result: {
        categories: { category: getMockCategories() },
      },
    },
  };
}

export async function GET() {
  const cached = getCachedResponse<Record<string, unknown>>(CACHE_KEY);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const tokens = await prisma.aeAccessToken.findMany({
      orderBy: { id: 'desc' },
      take: 1,
    });
    const access_token = tokens[0]?.accessToken;

    if (!access_token) {
      const payload = mockCategoriesResponse();
      setCachedResponse(CACHE_KEY, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    const TIMESTAMP = Date.now();
    const API_NAME = 'aliexpress.ds.category.get';

    const params = {
      method: API_NAME,
      access_token,
      timestamp: TIMESTAMP,
    };

    const BASE_URL = `https://api-sg.aliexpress.com/sync?method=${API_NAME}&access_token=${access_token}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

    const response = await fetch(BASE_URL + signApiRequest(params), {
      method: 'GET',
      cache: 'no-cache',
      signal: AbortSignal.timeout(6000),
    });

    const data = await response.json();
    const methodResponse = data.aliexpress_ds_category_get_response;

    const isError = !response.ok ||
                    data.error_response ||
                    (methodResponse && methodResponse.rsp_code && methodResponse.rsp_code !== 200 && methodResponse.rsp_code !== '200');

    if (isError) {
      console.warn('AliExpress categories API returned an error, falling back to mock categories.', data);
      const payload = mockCategoriesResponse();
      setCachedResponse(CACHE_KEY, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    setCachedResponse(CACHE_KEY, data, CACHE_TTL_MS);
    return NextResponse.json(data);
  } catch (err) {
    console.error('Exception fetching categories, falling back to mock categories:', err);
    return NextResponse.json(mockCategoriesResponse());
  }
}
