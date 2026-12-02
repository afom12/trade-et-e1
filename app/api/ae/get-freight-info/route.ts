import { signApiRequest, type SignApiRequestParams } from '@/lib/aeURLOld';
import { buildMockFreightOptions } from '@/lib/ae-mock-catalog';
import { isAeMockCatalogFallbackEnabled } from '@/lib/ae-route-fallback';
import { getValidAeAccessToken } from '@/lib/ae-token-exchange';
import { NextRequest, NextResponse } from 'next/server';

const API_NAME = 'aliexpress.logistics.buyer.freight.get';

function mockFreightResponse(productNum: number) {
  return {
    aliexpress_logistics_buyer_freight_get_response: {
      result: {
        aeop_freight_calculate_result_for_buyer_dtolist: {
          aeop_freight_calculate_result_for_buyer_d_t_o: buildMockFreightOptions(productNum),
        },
      },
    },
  };
}

export const POST = async (req: NextRequest) => {
  const TIMESTAMP = Date.now();
  const APP_KEY = process.env.ALIEXPRESS_APP_KEY!;
  
  try {
    const rawBody = await req.text();
    
    let body: { product_id?: string | number; sku_id?: string | number; product_num?: string | number };
    try {
        body = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body', details: rawBody }, { status: 400 });
    }

    const { product_id, sku_id, product_num } = body;

    if (!product_id) {
        return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const ACCESS_TOKEN = await getValidAeAccessToken();

    if (!ACCESS_TOKEN) {
      if (!isAeMockCatalogFallbackEnabled()) {
        return NextResponse.json(
          { error: 'AliExpress is not connected. Authorize AE before calculating freight.', ae_source: 'unavailable' },
          { status: 503 }
        );
      }

      console.log("No AliExpress access token found. Returning mock freight estimate because fallback is enabled.");
      return NextResponse.json(mockFreightResponse(parseInt(product_num?.toString() || '1')));
    }

    // Build the DTO
    // Note: Some AE APIs prefer strings for IDs to avoid precision loss
    const aeopFreightCalculateForBuyerDTO = {
      product_id: product_id.toString(),
      product_num: parseInt(product_num?.toString() || '1'),
      sku_id: sku_id?.toString(),
      country_code: 'ET',
    };

    const dtoEqualStr = JSON.stringify(aeopFreightCalculateForBuyerDTO);
    console.log('DTO Generated:', dtoEqualStr);

    // Build parameters for signing
    const params: SignApiRequestParams = {
      method: API_NAME,
      access_token: ACCESS_TOKEN,
      timestamp: TIMESTAMP,
      aeopFreightCalculateForBuyerDTO: dtoEqualStr,
    };

    // Construct the URL
    const searchParams = new URLSearchParams();
    searchParams.append('app_key', APP_KEY);
    searchParams.append('sign_method', 'sha256');
    searchParams.append('method', API_NAME);
    searchParams.append('timestamp', TIMESTAMP.toString());
    searchParams.append('access_token', ACCESS_TOKEN);
    searchParams.append('aeopFreightCalculateForBuyerDTO', dtoEqualStr);

    const signature = signApiRequest(params);
    const fullUrl = `https://api-sg.aliexpress.com/sync?${searchParams.toString()}&sign=${signature}`;

    const response = await fetch(fullUrl, {
      method: 'GET',
      cache: 'no-cache',
    });

    const responseText = await response.text();

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error('Failed to parse AliExpress response as JSON:', responseText);
      return NextResponse.json({ error: 'AliExpress returned invalid response', details: responseText }, { status: 502 });
    }
    
    // Check for AliExpress-level errors
    const aeResponse = data.aliexpress_logistics_buyer_freight_get_response;
    if (data.error_response || (aeResponse?.result && aeResponse.result.success === false)) {
      const errorDetail = data.error_response?.msg || aeResponse?.result?.error_desc || 'Unknown AliExpress error';
      if (!isAeMockCatalogFallbackEnabled()) {
        console.warn('AliExpress Freight API returned an error.', errorDetail);
        return NextResponse.json(
          { error: 'AliExpress freight calculation failed', ae_source: 'unavailable', details: errorDetail, ae_response: data },
          { status: 502 }
        );
      }

      console.warn('AliExpress Freight API returned an error, falling back to mock freight estimate because fallback is enabled.', errorDetail);
      return NextResponse.json(mockFreightResponse(parseInt(product_num?.toString() || '1')));
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    if (!isAeMockCatalogFallbackEnabled()) {
      console.error('Freight Route Exception:', error);
      return NextResponse.json(
        { error: 'AliExpress freight calculation failed', ae_source: 'unavailable' },
        { status: 502 }
      );
    }

    console.error('Freight Route Exception, falling back to mock freight estimate because fallback is enabled:', error);
    return NextResponse.json(mockFreightResponse(1));
  }
};
