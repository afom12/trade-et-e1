import { placeAliExpressOrder, type AeOrderCartItem } from '@/lib/ae-order-placement';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const POST = async (req: NextRequest) => {
  if (process.env.AE_ALLOW_DIRECT_PLACE_ORDER !== 'true') {
    return NextResponse.json(
      { error: 'Direct AliExpress order placement is disabled. Use Stripe checkout.' },
      { status: 403 }
    );
  }

  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.text();
    const { cart: cartString } = JSON.parse(body || '{}');

    const cart = (cartString ? JSON.parse(cartString) : []) as AeOrderCartItem[];
    const result = await placeAliExpressOrder(cart);
    return NextResponse.json(result, { status: result.status });
  } catch (error: unknown) {
    console.error("AE order exception:", error);
    return NextResponse.json(
      { success: false, error: 'AliExpress order placement failed' },
      { status: 502 }
    );
  }
};
