import { signApiRequest } from '@/lib/aeURL';
import { NextResponse } from 'next/server';

const TIMESTAMP = Date.now();
const APP_KEY = process.env.ALIEXPRESS_APP_KEY!;
const API_NAME = 'aliexpress.ds.category.get';
const BASE_URL = `https://api-sg.aliexpress.com/rest${API_NAME}?&app_key=${APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

export async function GET() {
  const params = {
    timestamp: TIMESTAMP,
  };

  const response = await fetch(BASE_URL + signApiRequest(params, API_NAME), {
    method: 'GET',
    cache: 'no-cache',
  });

  const data = await response.json();

  return NextResponse.json(data);
};
