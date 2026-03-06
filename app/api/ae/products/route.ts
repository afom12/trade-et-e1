import { signApiRequest } from '@/lib/aeURLOld';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (req: NextRequest) => {
  const TIMESTAMP = Date.now();
  const API_NAME = 'aliexpress.ds.recommend.feed.get';
  const query = req.nextUrl.searchParams;
  const feed_name =
    query.get('feed_name') || 'DS_Global_topsellers';
  const page_no = query.get('page_no') || 1;
  const BASE_URL = `https://api-sg.aliexpress.com/sync?feed_name=${feed_name}&target_currency=USD&method=aliexpress.ds.recommend.feed.get&page_no=${page_no}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

  const params = {
    feed_name,
    method: 'aliexpress.ds.recommend.feed.get',
    page_no,
    target_currency: 'USD',
    timestamp: TIMESTAMP,
  };

  const response = await fetch(BASE_URL + signApiRequest(params, API_NAME), {
    method: 'GET',
    cache: 'no-cache',
  });

  const data = await response.json();
  const methodResponse = data.aliexpress_ds_recommend_feed_get_response;

  // Check for errors
  const isError = !response.ok || 
                  data.error_response || 
                  (methodResponse && methodResponse.rsp_code && methodResponse.rsp_code !== 200 && methodResponse.rsp_code !== '200');

  if (isError) {
    console.error('AliExpress API Feed Error:', {
      status: response.status,
      data: JSON.stringify(data)
    });
    const errorMsg = data.error_response?.msg || methodResponse?.rsp_msg || 'Unknown feed error';
    return NextResponse.json({ error: 'Failed to fetch products', details: errorMsg }, { status: 500 });
  }

  return NextResponse.json(data);
};
