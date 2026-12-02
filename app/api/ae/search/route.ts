import { signApiRequest, type SignApiRequestParams } from '@/lib/aeURLOld';
import { getCachedResponse, setCachedResponse } from '@/lib/ae-response-cache';
import { getPaginatedMockProducts } from '@/lib/ae-mock-catalog';
import { isAeMockCatalogFallbackEnabled } from '@/lib/ae-route-fallback';
import { getValidAeAccessToken } from '@/lib/ae-token-exchange';
import { NextRequest, NextResponse } from 'next/server';

const CACHE_TTL_MS = 45_000; // Search result pages are stable enough to reuse for 45s.


// Helper to filter mock catalog by query and return standard search format with pagination
const getMockSearchResponse = (keyWord: string | null, pageIndex: number = 1, pageSize: number = 16) => {
  const result = getPaginatedMockProducts(pageIndex, pageSize, keyWord || 'all', keyWord || '');

  const searchProducts = result.products.map(p => ({
    itemId: String(p.product_id),
    title: p.product_title,
    itemMainPic: p.product_main_image_url,
    targetSalePrice: p.target_sale_price,
    targetSalePriceCurrency: p.target_sale_price_currency,
    targetOriginalPrice: p.target_original_price,
    targetOriginalPriceCurrency: p.target_sale_price_currency,
    discount: p.discount,
    evaluateRate: p.evaluate_rate,
    orders: String(p.lastest_volume),
    cateId: "1"
  }));

  return {
    ae_source: 'mock',
    aliexpress_ds_text_search_response: {
      data: {
        products: {
          product: searchProducts
        },
        totalCount: result.totalCount
      }
    }
  };
};

export const GET = async (req: NextRequest) => {
  const TIMESTAMP = Date.now();
  const API_NAME = 'aliexpress.ds.text.search';
  const query = req.nextUrl.searchParams;

  const keyWord = query.get('q') || query.get('keyWord');
  const categoryId = query.get('categoryId') || query.get('category_id');
  const sortBy = query.get('sortBy') || query.get('sort');
  const pageIndex = query.get('pageIndex') || query.get('page_index') || '1';
  const pageSize = query.get('pageSize') || query.get('page_size') || '20';
  const currency = query.get('currency') || 'USD';
  const countryCode = query.get('countryCode') || 'ET';
  const local = query.get('local') || 'en_US';
  const cacheKey = `search:${keyWord ?? ''}:${categoryId ?? ''}:${sortBy ?? ''}:${pageIndex}:${pageSize}:${currency}:${countryCode}:${local}`;

  const cached = getCachedResponse<Record<string, unknown>>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const access_token = await getValidAeAccessToken();

    if (!access_token) {
      if (!isAeMockCatalogFallbackEnabled()) {
        return NextResponse.json(
          { error: 'AliExpress is not connected. Authorize AE before searching Global marketplace products.', ae_source: 'unavailable' },
          { status: 503 }
        );
      }

      const payload = getMockSearchResponse(keyWord, Number(pageIndex), Number(pageSize));
      setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    const params: SignApiRequestParams = {
      method: API_NAME,
      access_token: access_token,
      timestamp: TIMESTAMP,
      local: local,
      countryCode: countryCode,
      currency: currency,
      pageIndex: Number(pageIndex),
      pageSize: Number(pageSize),
    };

    if (keyWord) params.keyWord = keyWord;
    if (categoryId) params.categoryId = Number(categoryId);
    if (sortBy) params.sortBy = sortBy;

    const searchParams = new URLSearchParams();
    searchParams.append('app_key', process.env.ALIEXPRESS_APP_KEY!);
    searchParams.append('sign_method', 'sha256');
    
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null) {
        searchParams.append(key, params[key].toString());
      }
    });

    const BASE_URL = `https://api-sg.aliexpress.com/sync?${searchParams.toString()}&sign=`;
    const signedUrl = BASE_URL + signApiRequest(params);

    const response = await fetch(signedUrl, {
      method: 'GET',
      cache: 'no-cache',
      signal: AbortSignal.timeout(6000), // Prevent indefinite hanging if server drops
    });

    const data = await response.json();
    const methodResponse = data.aliexpress_ds_text_search_response;
    const errorCode = data.error_response?.code || 
                      methodResponse?.code || 
                      methodResponse?.rsp_code || 
                      methodResponse?.data?.code || 
                      methodResponse?.result?.code;
    
    const isError = !response.ok || 
                    !!data.error_response || 
                    (errorCode !== undefined && 
                     errorCode !== '200' && 
                     errorCode !== 200 && 
                     errorCode !== '00' && 
                     errorCode !== '0' && 
                     errorCode !== 0 &&
                     errorCode !== 'OK');

    if (isError) {
      if (!isAeMockCatalogFallbackEnabled()) {
        console.warn("AliExpress Search API returned error.", data);
        return NextResponse.json(
          { error: 'AliExpress product search failed', ae_source: 'unavailable', details: data.error_response },
          { status: 502 }
        );
      }

      console.warn("AliExpress Search API returned error, falling back to mock search filtering.", data);
      const payload = getMockSearchResponse(keyWord);
      setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
      return NextResponse.json(payload);
    }

    const payload = { ...data, ae_source: 'aliexpress' };
    setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
    return NextResponse.json(payload);
  } catch (error: unknown) {
    if (!isAeMockCatalogFallbackEnabled()) {
      console.error('Search Route Exception fetching AliExpress results:', error);
      return NextResponse.json(
        { error: 'AliExpress product search failed', ae_source: 'unavailable' },
        { status: 502 }
      );
    }

    console.error('Search Route Exception, falling back to mock search filtering:', error);
    return NextResponse.json(getMockSearchResponse(keyWord));
  }
};
