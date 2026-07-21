import { signApiRequest } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';
import { getCachedResponse, setCachedResponse } from '@/lib/ae-response-cache';
import { getPaginatedMockProducts } from '@/lib/ae-mock-catalog';
import { NextRequest, NextResponse } from 'next/server';

const CACHE_TTL_MS = 45_000; // Product feed pages are stable enough to reuse for 45s.


export const GET = async (req: NextRequest) => {
  const TIMESTAMP = Date.now();
  const API_NAME = 'aliexpress.ds.recommend.feed.get';
  const query = req.nextUrl.searchParams;
  const feed_name = query.get('feed_name') || 'DS_Global_topsellers';
  const page_no = Number(query.get('page_no') || query.get('page') || 1);
  const pageSize = Number(query.get('pageSize') || query.get('page_size') || 16);
  const cacheKey = `products:${feed_name}:${page_no}:${pageSize}`;

  const cached = getCachedResponse<Record<string, unknown>>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    // 1. Get the latest access token from database
    const tokens = await prisma.aeAccessToken.findMany({
      orderBy: { id: 'desc' },
      take: 1,
    });
    const access_token = tokens[0]?.accessToken;

    // If no access token is available, gracefully return the high-quality mock database products
    if (!access_token) {
      const paginated = getPaginatedMockProducts(page_no, pageSize);
      const payload = {
        aliexpress_ds_recommend_feed_get_response: {
          result: {
            total_record_count: paginated.totalCount,
            products: {
              traffic_product_d_t_o: paginated.products
            }
          }
        }
      };
      setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    const BASE_URL = `https://api-sg.aliexpress.com/sync?feed_name=${feed_name}&target_currency=USD&method=${API_NAME}&page_no=${page_no}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&access_token=${access_token}&sign=`;

    const params = {
      feed_name,
      method: API_NAME,
      page_no,
      target_currency: 'USD',
      timestamp: TIMESTAMP,
      access_token: access_token
    };

    const response = await fetch(BASE_URL + signApiRequest(params), {
      method: 'GET',
      cache: 'no-cache',
      signal: AbortSignal.timeout(6000), // Prevent infinite hanging if Singapore servers drop/time out
    });

    const data = await response.json();
    const methodResponse = data.aliexpress_ds_recommend_feed_get_response;

    const isError = !response.ok || 
                    data.error_response || 
                    (methodResponse && methodResponse.rsp_code && methodResponse.rsp_code !== 200 && methodResponse.rsp_code !== '200');

    // If AliExpress returns an error or has zero products in feed, fallback to mock products instead of failing
    if (isError || !methodResponse?.result?.products?.traffic_product_d_t_o?.length) {
      console.warn("AliExpress feed API connection returned empty or error, falling back to mock product catalog.", data);
      const paginated = getPaginatedMockProducts(page_no, pageSize);
      const payload = {
        aliexpress_ds_recommend_feed_get_response: {
          result: {
            total_record_count: paginated.totalCount,
            products: {
              traffic_product_d_t_o: paginated.products
            }
          }
        }
      };
      setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    setCachedResponse(cacheKey, data, CACHE_TTL_MS);
    return NextResponse.json(data);
  } catch (err) {
    console.error('Exception fetching global products, falling back to mock catalog:', err);
    const paginated = getPaginatedMockProducts(page_no, pageSize);
    return NextResponse.json({
      aliexpress_ds_recommend_feed_get_response: {
        result: {
          total_record_count: paginated.totalCount,
          products: {
            traffic_product_d_t_o: paginated.products
          }
        }
      }
    });
  }
};
