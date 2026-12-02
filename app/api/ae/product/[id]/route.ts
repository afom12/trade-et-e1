import { signApiRequest } from '@/lib/aeURLOld';
import { getCachedResponse, setCachedResponse } from '@/lib/ae-response-cache';
import { buildMockProductDetail } from '@/lib/ae-mock-catalog';
import { isAeMockCatalogFallbackEnabled } from '@/lib/ae-route-fallback';
import { getValidAeAccessToken } from '@/lib/ae-token-exchange';
import { NextRequest, NextResponse } from 'next/server';

const CACHE_TTL_MS = 60_000; // Product detail pages are stable enough to reuse for a minute.

function getAeErrorMessage(data: Record<string, unknown>) {
  const errorResponse = data.error_response;
  if (typeof errorResponse === 'object' && errorResponse !== null) {
    const record = errorResponse as Record<string, unknown>;
    const message = record.msg || record.message || record.sub_msg || record.code;
    if (typeof message === 'string') return message;
  }

  const methodResponse = data.aliexpress_ds_product_get_response;
  if (typeof methodResponse === 'object' && methodResponse !== null) {
    const record = methodResponse as Record<string, unknown>;
    const message = record.msg || record.message || record.error_msg || record.error_desc || record.rsp_code;
    if (typeof message === 'string') return message;
    if (typeof message === 'number') return String(message);
  }

  return 'AliExpress product detail failed';
}

function mockDetailResponse(id: string) {
  const numericId = Number(id);
  const mock = Number.isFinite(numericId) ? buildMockProductDetail(numericId) : null;
  // `result: null` (not a thrown error) makes the client render its existing
  // clean "Product not found" state instead of a raw technical error message.
  return { ae_source: 'mock', aliexpress_ds_product_get_response: { result: mock } };
}

export const GET = async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) => {
  const { id } = await context.params;
  const API_NAME = 'aliexpress.ds.product.get';
  const TIMESTAMP = Date.now();
  const cacheKey = `product:${id}`;

  const cached = getCachedResponse<Record<string, unknown>>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const access_token = await getValidAeAccessToken();

    if (!access_token) {
      if (!isAeMockCatalogFallbackEnabled()) {
        return NextResponse.json(
          { error: 'AliExpress is not connected. Authorize AE before loading Global marketplace product details.', ae_source: 'unavailable' },
          { status: 503 }
        );
      }

      console.log("No AliExpress access token found. Returning mock product detail if available.");
      const payload = mockDetailResponse(id);
      setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    const BASE_URL = `https://api-sg.aliexpress.com/sync?access_token=${access_token}&target_currency=USD&product_id=${id}&target_language=en&ship_to_country=ET&method=${API_NAME}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

    const params = {
      access_token,
      target_currency: 'USD',
      target_language: 'en',
      ship_to_country: 'ET',
      method: API_NAME,
      product_id: id,
      timestamp: TIMESTAMP,
    };

    const response = await fetch(BASE_URL + signApiRequest(params), {
      method: 'GET',
      cache: 'no-cache',
      signal: AbortSignal.timeout(6000),
    });

    const data = await response.json();
    const methodResponse = data.aliexpress_ds_product_get_response;

    const isError = !response.ok ||
                    data.error_response ||
                    (methodResponse && methodResponse.rsp_code && methodResponse.rsp_code !== 200 && methodResponse.rsp_code !== '200') ||
                    !methodResponse?.result;

    if (isError) {
      if (!isAeMockCatalogFallbackEnabled()) {
        console.warn('AliExpress product detail API returned an error.', {
          status: response.status,
          id,
        });
        return NextResponse.json(
          { error: 'AliExpress product detail failed', ae_source: 'unavailable', details: getAeErrorMessage(data) },
          { status: 502 }
        );
      }

      console.warn('AliExpress product detail API returned an error, falling back to mock product detail.', {
        status: response.status,
        id,
      });
      const payload = mockDetailResponse(id);
      setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    const payload = { ...data, ae_source: 'aliexpress' };
    setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
    return NextResponse.json(payload);
  } catch (err) {
    if (!isAeMockCatalogFallbackEnabled()) {
      console.error('Exception fetching AliExpress product detail:', err);
      return NextResponse.json(
        { error: 'AliExpress product detail failed', ae_source: 'unavailable' },
        { status: 502 }
      );
    }

    console.error('Exception fetching product detail, falling back to mock product detail:', err);
    return NextResponse.json(mockDetailResponse(id));
  }
};
