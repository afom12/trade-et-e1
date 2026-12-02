import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildAeAuthorizeUrl,
  getAeCallbackUrl,
  getAppBaseUrl,
} from '../lib/ae-oauth';

describe('AliExpress OAuth URL helpers', () => {
  it('uses NEXT_BASE_URL before request origin and strips trailing slash', () => {
    const previous = process.env.NEXT_BASE_URL;
    process.env.NEXT_BASE_URL = 'https://tradethiopia.com/';

    assert.equal(getAppBaseUrl('https://preview.example.com'), 'https://tradethiopia.com');
    assert.equal(getAeCallbackUrl('https://preview.example.com'), 'https://tradethiopia.com/api/ae/callback');

    restoreEnv('NEXT_BASE_URL', previous);
  });

  it('builds the AliExpress authorize URL with encoded callback and app key', () => {
    const previousBase = process.env.NEXT_BASE_URL;
    const previousPublicBase = process.env.NEXT_PUBLIC_APP_URL;
    const previousAuthBase = process.env.BETTER_AUTH_URL;
    const previousKey = process.env.ALIEXPRESS_APP_KEY;
    delete process.env.NEXT_BASE_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.BETTER_AUTH_URL;
    process.env.ALIEXPRESS_APP_KEY = '503202';

    const url = new URL(buildAeAuthorizeUrl('https://tradethiopia.com'));

    assert.equal(url.origin + url.pathname, 'https://api-sg.aliexpress.com/oauth/authorize');
    assert.equal(url.searchParams.get('response_type'), 'code');
    assert.equal(url.searchParams.get('force_auth'), 'true');
    assert.equal(url.searchParams.get('redirect_uri'), 'https://tradethiopia.com/api/ae/callback');
    assert.equal(url.searchParams.get('client_id'), '503202');

    restoreEnv('NEXT_BASE_URL', previousBase);
    restoreEnv('NEXT_PUBLIC_APP_URL', previousPublicBase);
    restoreEnv('BETTER_AUTH_URL', previousAuthBase);
    restoreEnv('ALIEXPRESS_APP_KEY', previousKey);
  });
});

function restoreEnv(key: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
}
