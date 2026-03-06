import { signApiRequest } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';

import { NextRequest, NextResponse } from 'next/server';

const API_NAME = 'aliexpress.ds.order.create';

export const POST = async (req: NextRequest) => {
  const TIMESTAMP = Date.now();
  const body = await req.text();

  const { cart: cartString } = JSON.parse(body);

  const cart = JSON.parse(cartString);

  // Map cart items according to AE DS Order Create documentation
  const formattedProductItems = cart.map((item: any) => ({
    product_id: parseInt(item.product_id || item.productId),
    product_count: parseInt(item.product_count || item.quantity),
    sku_attr: (item.sku_attr || '').toString(),
    logistics_service_name: item.logistics_service_name || item.logistics?.service_name || 'Aliexpress Selection Standard',
    order_memo: item.order_memo || ''
  }));

  console.log({formattedProductItems});

  const tokens = await prisma.aeAccessToken.findMany({
    orderBy: { id: 'desc' },
    take: 1,
  });

  const ACCESS_TOKEN = tokens[0]?.accessToken;

  if (!ACCESS_TOKEN) {
    return NextResponse.json({ error: 'Access token not found' }, { status: 404 });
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

  const data = await response.json();

  console.log({data: data.aliexpress_ds_order_create_response?.result});

  return NextResponse.json(data);
};
