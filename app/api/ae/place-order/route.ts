import { signApiRequest } from '@/lib/aeURLOld';
import { getValidAeAccessToken } from '@/lib/ae-token-exchange';

import { NextRequest, NextResponse } from 'next/server';

const API_NAME = 'aliexpress.ds.order.create';

interface AeOrderCartItem {
  product_id?: string | number;
  productId?: string | number;
  product_count?: string | number;
  quantity?: string | number;
  sku_attr?: string | number;
  logistics_service_name?: string;
  logistics?: { service_name?: string };
  order_memo?: string;
}

export const POST = async (req: NextRequest) => {
  try {
    const TIMESTAMP = Date.now();
    const body = await req.text();
    const { cart: cartString } = JSON.parse(body || '{}');

    const cart = (cartString ? JSON.parse(cartString) : []) as AeOrderCartItem[];

    // Map cart items according to AE DS Order Create documentation
    const formattedProductItems = cart.map((item) => ({
      product_id: parseInt(String(item.product_id || item.productId || '0')),
      product_count: parseInt(String(item.product_count || item.quantity || '1')),
      sku_attr: (item.sku_attr || '').toString(),
      logistics_service_name: item.logistics_service_name || item.logistics?.service_name || 'Aliexpress Selection Standard',
      order_memo: item.order_memo || ''
    }));

    if (!formattedProductItems.length || formattedProductItems.some((item) => !item.product_id || !item.sku_attr)) {
      return NextResponse.json(
        { success: false, error: 'Invalid AliExpress order payload. Product ID and SKU attributes are required.' },
        { status: 400 }
      );
    }

    const ACCESS_TOKEN = await getValidAeAccessToken();

    if (!ACCESS_TOKEN) {
      return NextResponse.json(
        { success: false, error: 'AliExpress is not connected. Authorize AE before placing orders.' },
        { status: 503 }
      );
    }

    const param_place_order_request4_open_api_d_t_o = {
      logistics_address: {
        address: 'Bole subcity wereda 09 Addis Ababa, house number new',
        address2: '',
        birthday: null,
        city: 'Addis Ababa',
        contact_person: 'Abel Tsegaye',
        country: 'ET',
        cpf: '',
        fax_area: '',
        fax_country: '',
        fax_number: '',
        full_name: 'Abel Tsegaye',
        locale: 'local',
        mobile_no: '911190093',
        passport_no: 'ET093924235',
        passport_no_date: '05-05-2023',
        passport_organization: 'Ethio',
        phone_area: '+251',
        phone_country: '+251',
        phone_number: '911190093',
        province: 'Addis Ababa',
        tax_number: '',
        zip: '90210',
        rut_no: '',
        foreigner_passport_no: '',
        is_foreigner: true,
        vat_no: '',
        tax_company: '',
        location_tree_address_id: '',
      },
      product_items: formattedProductItems,
    };

    const jsonString = JSON.stringify(param_place_order_request4_open_api_d_t_o);
    const encodedString = encodeURIComponent(jsonString);

    const BASE_URL = `https://api-sg.aliexpress.com/sync?param_place_order_request4_open_api_d_t_o=${encodedString}&method=${API_NAME}&app_key=${process.env.ALIEXPRESS_APP_KEY}&sign_method=sha256&access_token=${ACCESS_TOKEN}&timestamp=${TIMESTAMP}&sign=`;

    const params = {
      method: API_NAME,
      param_place_order_request4_open_api_d_t_o: JSON.stringify(
        param_place_order_request4_open_api_d_t_o
      ),
      access_token: ACCESS_TOKEN,
      timestamp: TIMESTAMP,
    };

    const response = await fetch(BASE_URL + signApiRequest(params), {
      method: 'GET',
      cache: 'no-cache',
    });

    const data = await response.json().catch(() => null);

    if (data && (data.aliexpress_ds_order_create_response?.result?.is_success || data.success)) {
      return NextResponse.json({ ...data, success: true, ae_source: 'aliexpress' });
    }

    const aeError = data?.error_response?.msg ||
      data?.aliexpress_ds_order_create_response?.result?.error_msg ||
      data?.aliexpress_ds_order_create_response?.result?.error_code ||
      'AliExpress order placement failed';

    console.warn('AliExpress order placement failed.', data);
    return NextResponse.json(
      { success: false, error: aeError, ae_source: 'unavailable', ae_response: data },
      { status: 502 }
    );
  } catch (error: unknown) {
    console.error("AE order exception:", error);
    return NextResponse.json(
      { success: false, error: 'AliExpress order placement failed' },
      { status: 502 }
    );
  }
};
