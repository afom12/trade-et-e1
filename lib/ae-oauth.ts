export const AE_AUTH_BASE_URL = 'https://api-sg.aliexpress.com/oauth/authorize';

export function getAeAppKey(): string {
  const appKey = process.env.ALIEXPRESS_APP_KEY;
  if (!appKey) {
    throw new Error('ALIEXPRESS_APP_KEY is not configured');
  }
  return appKey;
}

export function getAppBaseUrl(requestOrigin: string): string {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    requestOrigin
  ).replace(/\/$/, '');
}

export function getAeCallbackUrl(requestOrigin: string): string {
  return `${getAppBaseUrl(requestOrigin)}/api/ae/callback`;
}

export function buildAeAuthorizeUrl(requestOrigin: string): string {
  const url = new URL(AE_AUTH_BASE_URL);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('force_auth', 'true');
  url.searchParams.set('redirect_uri', getAeCallbackUrl(requestOrigin));
  url.searchParams.set('client_id', getAeAppKey());
  return url.toString();
}
