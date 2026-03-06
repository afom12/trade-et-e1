import { signApiRequest } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) => {
  const { id } = await context.params;
  const API_NAME = 'aliexpress.ds.product.get';
  const TIMESTAMP = Date.now();

  // get access toekn
  const tokens = await prisma.aeAccessToken.findMany({
    orderBy: { id: 'desc' },
    take: 1,
  });

  const access_token = tokens[0]?.accessToken;

  if (!access_token) {
    return NextResponse.json({ error: 'Access token not found' }, { status: 404 });
  }

  const BASE_URL = `https://api-sg.aliexpress.com/sync?access_token=${access_token}&target_currency=USD&product_id=${id}&target_language=en&ship_to_country=ET&method=${API_NAME}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

  const params = {
    access_token,
    target_currency: 'USD',
    target_language: 'en',
    ship_to_country: 'ET',
    method: 'aliexpress.ds.product.get',
    product_id: id,
    timestamp: TIMESTAMP,
  };

  const response = await fetch(BASE_URL + signApiRequest(params, API_NAME), {
    method: 'GET',
    cache: 'no-cache',
  });

  const data = await response.json();
  const methodResponse = data.aliexpress_ds_product_get_response;

  // Check for errors in the top level or within the method response
  const isError = !response.ok || 
                  data.error_response || 
                  (methodResponse && methodResponse.rsp_code && methodResponse.rsp_code !== 200 && methodResponse.rsp_code !== '200');

  if (isError) {
    console.error('AliExpress API Error:', {
      status: response.status,
      data: JSON.stringify(data),
      id
    });

    const errorMsg = data.error_response?.msg || 
                   methodResponse?.rsp_msg || 
                   'AliExpress API error occurred';

    return NextResponse.json(
      { error: 'AliExpress API returned an error', details: errorMsg }, 
      { status: response.status === 200 ? 500 : response.status }
    );
  }

  return NextResponse.json(data);
};
