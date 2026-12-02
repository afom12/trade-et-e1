import { signApiRequest } from '@/lib/aeURL';
import prisma from '@/lib/prisma';

export interface AeTokenFallbacks {
  refreshToken?: string;
  havanaId?: string;
  refreshTokenValidTime?: string;
  refreshExpiresIn?: string;
  expiresIn?: string;
  expireTime?: string;
}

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
  const url = `https://api-sg.aliexpress.com/rest${API_NAME}?code=${encodeURIComponent(code)}&app_key=${process.env.ALIEXPRESS_APP_KEY!}&sign_method=sha256&timestamp=${timestamp}&sign=${signApiRequest(params, API_NAME)}`;

  const response = await fetch(url, { method: 'GET', cache: 'no-cache', signal: AbortSignal.timeout(8000) });
  return response.json();
}

/** Exchanges a stored refresh token for a fresh access token. */
export async function refreshAeToken(refreshToken: string): Promise<AeTokenResponse> {
  const API_NAME = '/auth/token/refresh';
  const timestamp = Date.now();
  const params = { refresh_token: refreshToken, timestamp };
  const url = `https://api-sg.aliexpress.com/rest${API_NAME}?refresh_token=${encodeURIComponent(refreshToken)}&app_key=${process.env.ALIEXPRESS_APP_KEY!}&sign_method=sha256&timestamp=${timestamp}&sign=${signApiRequest(params, API_NAME)}`;

  const response = await fetch(url, { method: 'GET', cache: 'no-cache', signal: AbortSignal.timeout(8000) });
  return response.json();
}

/**
 * Persists a token response against our internal `userId` (the signed-in
 * admin who authorized the app), never AliExpress's own `user_id`/`havana_id`
 * — those aren't rows in our `user` table and writing them into the FK
 * column throws a foreign-key violation.
 */
export async function saveAeToken(
  userId: string,
  data: AeTokenResponse,
  fallbackCode: string,
  fallbackTokens: AeTokenFallbacks = {}
) {
  const accessToken = data.access_token;
  const refreshToken = data.refresh_token ?? fallbackTokens.refreshToken;

  if (!accessToken || !refreshToken) {
    throw new Error('AliExpress token response did not include a usable token pair');
  }

  return prisma.aeAccessToken.create({
    data: {
      userId,
      refreshTokenValidTime: String(data.refresh_token_valid_time ?? fallbackTokens.refreshTokenValidTime ?? ''),
      accessToken,
      refreshToken,
      havanaId: String(data.havana_id ?? fallbackTokens.havanaId ?? ''),
      refreshExpiresIn: String(data.refresh_expires_in ?? fallbackTokens.refreshExpiresIn ?? ''),
      expiresIn: String(data.expires_in ?? fallbackTokens.expiresIn ?? ''),
      expireTime: String(data.expire_time ?? fallbackTokens.expireTime ?? ''),
      code: fallbackCode,
    },
  });
}

export async function getValidAeAccessToken(): Promise<string | null> {
  const current = await prisma.aeAccessToken.findFirst({
    orderBy: { id: 'desc' },
  });

  if (!current?.accessToken) {
    return null;
  }

  const expireTime = Number(current.expireTime);
  const refreshTokenValidTime = Number(current.refreshTokenValidTime);
  const isExpired = Number.isFinite(expireTime) && expireTime <= Date.now();
  const shouldRefresh = Number.isFinite(expireTime) && expireTime <= Date.now() + 5 * 60 * 1000;
  const canRefresh =
    Boolean(current.refreshToken) &&
    (!Number.isFinite(refreshTokenValidTime) || refreshTokenValidTime > Date.now());

  if (!shouldRefresh || !canRefresh) {
    return isExpired ? null : current.accessToken;
  }

  try {
    const data = await refreshAeToken(current.refreshToken);
    if (!data.access_token) {
      console.error('AliExpress automatic token refresh failed:', data.error_response ?? data);
      return isExpired ? null : current.accessToken;
    }

    const refreshed = await saveAeToken(current.userId, data, current.code, {
      refreshToken: current.refreshToken,
      havanaId: current.havanaId,
      refreshTokenValidTime: current.refreshTokenValidTime,
      refreshExpiresIn: current.refreshExpiresIn,
      expiresIn: current.expiresIn,
      expireTime: current.expireTime,
    });

    return refreshed.accessToken;
  } catch (err) {
    console.error('AliExpress automatic token refresh exception:', err);
    return isExpired ? null : current.accessToken;
  }
}
