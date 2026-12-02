import { signApiRequest, type SignApiRequestParams } from '@/lib/aeURLOld';
import { getCachedResponse, setCachedResponse } from '@/lib/ae-response-cache';
import { getPaginatedMockProducts } from '@/lib/ae-mock-catalog';
import { aeUnavailableResponse, isAeMockCatalogFallbackEnabled } from '@/lib/ae-route-fallback';
import { getValidAeAccessToken } from '@/lib/ae-token-exchange';
import { NextRequest, NextResponse } from 'next/server';

const CACHE_TTL_MS = 45_000; // Product feed pages are stable enough to reuse for 45s.
const FEEDNAME_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const RECOMMEND_FEED_API_NAME = 'aliexpress.ds.recommend.feed.get';
const FEEDNAME_API_NAME = 'aliexpress.ds.feedname.get';
const LEGACY_DEFAULT_FEED_NAME = 'DS_Global_topsellers';

interface AeFeedProductResponse {
  error_response?: unknown;
  ae_source?: string;
  ae_feed_name?: string;
  ae_feed_candidates?: string[];
  aliexpress_ds_recommend_feed_get_response?: {
    result?: {
      current_record_count?: number;
      total_record_count?: number;
      is_finished?: boolean;
      products?: {
        traffic_product_d_t_o?: unknown[];
      };
    };
    rsp_code?: number | string;
  };
}

interface AeFeedNameResponse {
  error_response?: unknown;
  aliexpress_ds_feedname_get_response?: {
    resp_result?: {
      result?: {
        current_record_count?: number;
        promos?: {
          promo?: AeFeedPromo[] | AeFeedPromo;
        };
      };
      resp_code?: number | string;
      resp_msg?: string;
    };
  };
}

interface AeFeedPromo {
  promo_name?: string;
  promo_desc?: string;
  product_num?: number;
}

function getDefaultFeedName() {
  return process.env.AE_DEFAULT_FEED_NAME || LEGACY_DEFAULT_FEED_NAME;
}

function appendSignedUrlParams(params: SignApiRequestParams) {
  const searchParams = new URLSearchParams();
  searchParams.set('app_key', process.env.ALIEXPRESS_APP_KEY!);
  searchParams.set('sign_method', 'sha256');

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  }

  searchParams.set('sign', signApiRequest({ ...params }));
  return searchParams.toString();
}

function getFeedProducts(data: AeFeedProductResponse) {
  return data.aliexpress_ds_recommend_feed_get_response?.result?.products?.traffic_product_d_t_o || [];
}

function isFeedResponseError(response: Response, data: AeFeedProductResponse) {
  const methodResponse = data.aliexpress_ds_recommend_feed_get_response;
  return !response.ok ||
    Boolean(data.error_response) ||
    Boolean(methodResponse?.rsp_code && methodResponse.rsp_code !== 200 && methodResponse.rsp_code !== '200');
}

async function fetchRecommendedFeed(accessToken: string, feedName: string, pageNo: number) {
  const timestamp = Date.now();
  const params: SignApiRequestParams = {
    feed_name: feedName,
    method: RECOMMEND_FEED_API_NAME,
    page_no: pageNo,
    target_currency: 'USD',
    timestamp,
    access_token: accessToken,
  };

  const response = await fetch(`https://api-sg.aliexpress.com/sync?${appendSignedUrlParams(params)}`, {
    method: 'GET',
    cache: 'no-cache',
    signal: AbortSignal.timeout(6000),
  });

  const data = await response.json() as AeFeedProductResponse;
  return { response, data };
}

async function fetchAvailableFeedNames(accessToken: string) {
  const appSignature = process.env.AE_FEED_APP_SIGNATURE;
  const cacheKey = `feednames:${appSignature || 'all'}`;
  const cached = getCachedResponse<string[]>(cacheKey);
  if (cached) return cached;

  const params: SignApiRequestParams = {
    method: FEEDNAME_API_NAME,
    timestamp: Date.now(),
    access_token: accessToken,
  };

  if (appSignature) {
    params.app_signature = appSignature;
  }

  const response = await fetch(`https://api-sg.aliexpress.com/sync?${appendSignedUrlParams(params)}`, {
    method: 'GET',
    cache: 'no-cache',
    signal: AbortSignal.timeout(6000),
  });

  const data = await response.json() as AeFeedNameResponse;
  const result = data.aliexpress_ds_feedname_get_response?.resp_result;
  const isError = !response.ok ||
    Boolean(data.error_response) ||
    Boolean(result?.resp_code && result.resp_code !== 200 && result.resp_code !== '200');

  if (isError) {
    console.warn('AliExpress feedname API returned an error.', data);
    return [];
  }

  const rawPromos = result?.result?.promos?.promo;
  const promos = Array.isArray(rawPromos) ? rawPromos : rawPromos ? [rawPromos] : [];
  const feedNames = promos
    .filter((promo) => Number(promo.product_num || 0) > 0)
    .map((promo) => promo.promo_name?.trim())
    .filter((feedName): feedName is string => Boolean(feedName));

  setCachedResponse(cacheKey, feedNames, FEEDNAME_CACHE_TTL_MS);
  return feedNames;
}


export const GET = async (req: NextRequest) => {
  const query = req.nextUrl.searchParams;
  const feed_name = query.get('feed_name') || getDefaultFeedName();
  const page_no = Number(query.get('page_no') || query.get('page') || 1);
  const pageSize = Number(query.get('pageSize') || query.get('page_size') || 16);
  const cacheKey = `products:${feed_name}:${page_no}:${pageSize}`;

  const cached = getCachedResponse<Record<string, unknown>>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const access_token = await getValidAeAccessToken();

    if (!access_token) {
      if (!isAeMockCatalogFallbackEnabled()) {
        const unavailable = aeUnavailableResponse('AliExpress is not connected. Authorize AE before loading Global marketplace products.');
        return NextResponse.json(unavailable.body, { status: unavailable.status });
      }

      const paginated = getPaginatedMockProducts(page_no, pageSize);
      const payload = {
        ae_source: 'mock',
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

    let { response, data } = await fetchRecommendedFeed(access_token, feed_name, page_no);
    let activeFeedName = feed_name;
    let feedCandidates: string[] = [];
    let isError = isFeedResponseError(response, data);
    let products = getFeedProducts(data);

    if (!isError && products.length === 0) {
      feedCandidates = await fetchAvailableFeedNames(access_token);

      for (const candidate of feedCandidates) {
        if (candidate === feed_name) continue;
        const candidateResult = await fetchRecommendedFeed(access_token, candidate, page_no);
        const candidateProducts = getFeedProducts(candidateResult.data);
        if (!isFeedResponseError(candidateResult.response, candidateResult.data) && candidateProducts.length > 0) {
          response = candidateResult.response;
          data = candidateResult.data;
          activeFeedName = candidate;
          products = candidateProducts;
          isError = false;
          break;
        }
      }
    }

    if (isError || products.length === 0) {
      if (!isAeMockCatalogFallbackEnabled()) {
        console.warn("AliExpress feed API connection returned empty or error.", {
          requestedFeedName: feed_name,
          triedFeedNames: [feed_name, ...feedCandidates.filter((candidate) => candidate !== feed_name)],
          data,
        });
        return NextResponse.json(
          {
            error: 'AliExpress product feed failed',
            ae_source: 'unavailable',
            ae_feed_name: activeFeedName,
            ae_feed_candidates: feedCandidates,
            details: data.error_response,
          },
          { status: 502 }
        );
      }

      console.warn("AliExpress feed API connection returned empty or error, falling back to mock product catalog.", data);
      const paginated = getPaginatedMockProducts(page_no, pageSize);
      const payload = {
        ae_source: 'mock',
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

    const payload = {
      ...data,
      ae_source: 'aliexpress',
      ae_feed_name: activeFeedName,
      ae_feed_candidates: feedCandidates,
    };
    setCachedResponse(cacheKey, payload, CACHE_TTL_MS);
    return NextResponse.json(payload);
  } catch (err) {
    if (!isAeMockCatalogFallbackEnabled()) {
      console.error('Exception fetching global products from AliExpress:', err);
      return NextResponse.json(
        { error: 'AliExpress product feed failed', ae_source: 'unavailable' },
        { status: 502 }
      );
    }

    console.error('Exception fetching global products, falling back to mock catalog:', err);
    const paginated = getPaginatedMockProducts(page_no, pageSize);
    return NextResponse.json({
      ae_source: 'mock',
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
