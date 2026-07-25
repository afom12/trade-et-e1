import { signApiRequest } from '@/lib/aeURL';
import prisma from '@/lib/prisma';

const APP_KEY = process.env.ALIEXPRESS_APP_KEY!;

export interface AeTokenResponse {
  access_token?: string;
  refresh_token?: string;
  user_id?: string;
  havana_id?: string;
  refresh_expires_in?: number;
  expires_in?: number;
  expire_time?: number;
  refresh_token_valid_time?: number;
  error_response?: { code?: string; msg?: string };
  [key: string]: unknown;
}

/** Exchanges an AliExpress OAuth `code` for an access/refresh token pair. */
export async function exchangeAeCodeForToken(code: string): Promise<AeTokenResponse> {
  const API_NAME = '/auth/token/create';
  const timestamp = Date.now();
  const params = { code, timestamp };
  const url = `https://api-sg.aliexpress.com/rest${API_NAME}?code=${encodeURIComponent(code)}&app_key=${APP_KEY}&sign_method=sha256&timestamp=${timestamp}&sign=${signApiRequest(params, API_NAME)}`;

  const response = await fetch(url, { method: 'GET', cache: 'no-cache', signal: AbortSignal.timeout(8000) });
  return response.json();
}

/** Exchanges a stored refresh token for a fresh access token. */
export async function refreshAeToken(refreshToken: string): Promise<AeTokenResponse> {
  const API_NAME = '/auth/token/refresh';
  const timestamp = Date.now();
  const params = { refresh_token: refreshToken, timestamp };
  const url = `https://api-sg.aliexpress.com/rest${API_NAME}?refresh_token=${encodeURIComponent(refreshToken)}&app_key=${APP_KEY}&sign_method=sha256&timestamp=${timestamp}&sign=${signApiRequest(params, API_NAME)}`;

  const response = await fetch(url, { method: 'GET', cache: 'no-cache', signal: AbortSignal.timeout(8000) });
  return response.json();
}

/**
 * Persists a token response against our internal `userId` (the signed-in
 * admin who authorized the app), never AliExpress's own `user_id`/`havana_id`
 * — those aren't rows in our `user` table and writing them into the FK
 * column throws a foreign-key violation.
 */
export async function saveAeToken(userId: string, data: AeTokenResponse, fallbackCode: string) {
  return prisma.aeAccessToken.create({
    data: {
      userId,
      refreshTokenValidTime: String(data.refresh_token_valid_time ?? ''),
      accessToken: data.access_token!,
      refreshToken: data.refresh_token!,
      havanaId: String(data.havana_id ?? ''),
      refreshExpiresIn: String(data.refresh_expires_in ?? ''),
      expiresIn: String(data.expires_in ?? ''),
      expireTime: String(data.expire_time ?? ''),
      code: fallbackCode,
    },
  });
}
