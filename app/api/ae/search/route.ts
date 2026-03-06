import { signApiRequest, type SignApiRequestParams } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (req: NextRequest) => {
  const TIMESTAMP = Date.now();
  const API_NAME = 'aliexpress.ds.text.search';
  const query = req.nextUrl.searchParams;

  // Extracting search parameters from query string
  const keyWord = query.get('q') || query.get('keyWord');
  const categoryId = query.get('categoryId') || query.get('category_id');
  const sortBy = query.get('sortBy') || query.get('sort');
  const pageIndex = query.get('pageIndex') || query.get('page_index') || '1';
  const pageSize = query.get('pageSize') || query.get('page_size') || '20';
  const currency = query.get('currency') || 'USD';
  const countryCode = query.get('countryCode') || 'ET';
  const local = query.get('local') || 'en_US';

  try {
    // Standard procedure for DS APIs - get a valid access token
    const tokens = await prisma.aeAccessToken.findMany({
      orderBy: { id: 'desc' },
      take: 1,
    });

    const access_token = tokens[0]?.accessToken;

    if (!access_token) {
      return NextResponse.json({ error: 'Access token not found' }, { status: 404 });
    }

    // Build parameters for signing
    // These names match the provided documentation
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

    // Construct the BASE_URL with query parameters
    // Note: app_key and sign_method are added by signApiRequest during signature generation
    const searchParams = new URLSearchParams();
    searchParams.append('app_key', process.env.ALIEXPRESS_APP_KEY!);
    searchParams.append('sign_method', 'sha256');
    
    // Append all defined params to URL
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
    });

    const data = await response.json();
    
    // Check for AliExpress-level errors
    const methodResponse = data.aliexpress_ds_text_search_response;
    // Check both on the wrapper and the nested result/data if present
    const errorCode = data.error_response?.code || 
                      methodResponse?.code || 
                      methodResponse?.rsp_code || 
                      methodResponse?.data?.code || 
                      methodResponse?.result?.code;
    
    const errorMsg = data.error_response?.msg || 
                     methodResponse?.msg || 
                     methodResponse?.rsp_msg || 
                     methodResponse?.data?.msg || 
                     methodResponse?.result?.msg || 
                     methodResponse?.result?.rsp_msg;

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
      console.error('AliExpress Search API Error Context:', {
        status: response.status,
        errorCode,
        errorMsg
      });

      return NextResponse.json(
        { 
          error: 'AliExpress API returned an error', 
          details: errorMsg || 'Unknown AliExpress error',
          code: errorCode
        }, 
        { status: response.status === 200 ? 500 : response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown search error';
    console.error('Search Route Exception:', error);
    return NextResponse.json({ error: 'Internal server error', details: message }, { status: 500 });
  }
};
