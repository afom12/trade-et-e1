import * as crypto from 'crypto';

export interface SignApiRequestParams {
  [key: string]: string | number | null | undefined;
}

export function signApiRequest(
  params: SignApiRequestParams,
  apiName: string
): string {
  // If you are using migrated API,please do as step 1,add api_path into params.

  // sort all text parameters
  params.app_key = process.env.ALIEXPRESS_APP_KEY!;
  params.sign_method = 'sha256';
  const keys = Object.keys(params).sort();
  const appSecret = process.env.ALIEXPRESS_SECRET!;
  // concatenate all text parameters with key and value
  let query = '';
  // If you are using new platform API,please do as step 3
  // append API name
  //   query += apiName;
  for (const key of keys) {
    const value = params[key];
    if (value !== '' && value !== null && value !== undefined) {
      query += `${key}${value}`;
    }
  }

  // sign the whole request
  // @ts-ignore
  let bytes = crypto
    .createHmac('sha256', appSecret)
    .update(query, 'utf8')
    .digest();

  // finally : transfer sign result from binary to upper hex string
  return bytes!.toString('hex').toUpperCase();
}
