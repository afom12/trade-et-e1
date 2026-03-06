import { signApiRequest } from '@/lib/aeURL';
import { NextRequest, NextResponse } from 'next/server';

const TIMESTAMP = Date.now();
const APP_KEY = process.env.ALIEXPRESS_APP_KEY!;
const API_NAME = '/auth/token/create';

export const GET = async (req: NextRequest) => {
  const query = req.nextUrl.searchParams;
  const code = query.get('code');
  const BASE_URL = `https://api-sg.aliexpress.com/rest${API_NAME}?code=${code}&app_key=${APP_KEY}&sign_method=sha256&timestamp=${TIMESTAMP}&sign=`;

  const params = {
    code,
    timestamp: TIMESTAMP,
  };

  const response = await fetch(BASE_URL + signApiRequest(params, API_NAME), {
    method: 'GET',
    cache: 'no-cache',
  });

  const data = await response.json();

  return NextResponse.json(data);
};
