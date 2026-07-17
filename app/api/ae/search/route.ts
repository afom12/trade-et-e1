import { signApiRequest, type SignApiRequestParams } from '@/lib/aeURLOld';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

// Robust high-quality mock global products list
const MOCK_PRODUCTS = [
  {
    product_id: 10000001,
    product_title: "SmartPro 5G Premium Smartphone (OLED, 256GB, Triple Cam)",
    product_main_image_url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "699.00",
    target_sale_price_currency: "USD",
    target_original_price: "899.00",
    discount: "22%",
    evaluate_rate: "4.8",
    lastest_volume: 1250,
    first_level_category_name: "Consumer Electronics",
    second_level_category_name: "Smartphones",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000002,
    product_title: "AeroXT Quadcopter Drone (4K UHD Camera, GPS Assist)",
    product_main_image_url: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "299.00",
    target_sale_price_currency: "USD",
    target_original_price: "399.00",
    discount: "25%",
    evaluate_rate: "4.7",
    lastest_volume: 840,
    first_level_category_name: "Consumer Electronics",
    second_level_category_name: "Drones",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000003,
    product_title: "Elite ANC Wireless Bluetooth Headphones (Noise Cancelling)",
    product_main_image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "149.00",
    target_sale_price_currency: "USD",
    target_original_price: "199.00",
    discount: "25%",
    evaluate_rate: "4.9",
    lastest_volume: 3410,
    first_level_category_name: "Audio Devices",
    second_level_category_name: "Headphones",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000004,
    product_title: "Chronos Active Smartwatch (OLED Display, Heart Rate Tracker)",
    product_main_image_url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "89.00",
    target_sale_price_currency: "USD",
    target_original_price: "129.00",
    discount: "31%",
    evaluate_rate: "4.6",
    lastest_volume: 1890,
    first_level_category_name: "Smart Devices",
    second_level_category_name: "Smartwatches",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000005,
    product_title: "Quest X Pro Wireless Controller (Haptic Feedback, PC/Console)",
    product_main_image_url: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "49.00",
    target_sale_price_currency: "USD",
    target_original_price: "69.00",
    discount: "28%",
    evaluate_rate: "4.8",
    lastest_volume: 720,
    first_level_category_name: "Consumer Electronics",
    second_level_category_name: "Gaming Controllers",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000006,
    product_title: "NovaSound Waterproof Portable Bluetooth Speaker",
    product_main_image_url: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "79.00",
    target_sale_price_currency: "USD",
    target_original_price: "109.00",
    discount: "27%",
    evaluate_rate: "4.5",
    lastest_volume: 2410,
    first_level_category_name: "Audio Devices",
    second_level_category_name: "Portable Speakers",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000007,
    product_title: "ErgoType Mechanical Backlit Gaming Keyboard (Blue Switches)",
    product_main_image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "99.00",
    target_sale_price_currency: "USD",
    target_original_price: "139.00",
    discount: "28%",
    evaluate_rate: "4.7",
    lastest_volume: 980,
    first_level_category_name: "Computer Accessories",
    second_level_category_name: "Keyboards",
    product_detail_url: "#",
    shop_url: "#"
  },
  {
    product_id: 10000008,
    product_title: "FocusLens 4K Waterproof Action Camera (170° Wide Angle)",
    product_main_image_url: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80",
    target_sale_price: "129.00",
    target_sale_price_currency: "USD",
    target_original_price: "179.00",
    discount: "27%",
    evaluate_rate: "4.7",
    lastest_volume: 640,
    first_level_category_name: "Camera & Optics",
    second_level_category_name: "Action Cameras",
    product_detail_url: "#",
    shop_url: "#"
  }
];

// Helper to filter mock catalog by query and return standard search format
const getMockSearchResponse = (keyWord: string | null) => {
  const filtered = MOCK_PRODUCTS.filter(p => 
    !keyWord || 
    p.product_title.toLowerCase().includes(keyWord.toLowerCase()) || 
    p.second_level_category_name.toLowerCase().includes(keyWord.toLowerCase())
  );
  
  const searchProducts = filtered.map(p => ({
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
    aliexpress_ds_text_search_response: {
      data: {
        products: {
          product: searchProducts
        },
        totalCount: searchProducts.length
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

  try {
    const tokens = await prisma.aeAccessToken.findMany({
      orderBy: { id: 'desc' },
      take: 1,
    });
    const access_token = tokens[0]?.accessToken;

    if (!access_token) {
      console.log("No AliExpress access token found, returning filtered mock catalog results.");
      return NextResponse.json(getMockSearchResponse(keyWord));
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
      console.warn("AliExpress Search API returned error, falling back to mock search filtering.", data);
      return NextResponse.json(getMockSearchResponse(keyWord));
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error('Search Route Exception, falling back to mock search filtering:', error);
    return NextResponse.json(getMockSearchResponse(keyWord));
  }
};
