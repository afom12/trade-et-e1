import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

const return_url = process.env.NEXT_BASE_URL + '/global/thank-you';

export async function POST(req: NextRequest) {
  const body = await req.text();

  // parse the body to a JSON object
  const data = JSON.parse(body);

  const { cart: cartString } = data;

  const cart = JSON.parse(cartString);

  // remove unwanted fields image, product_desc, and price
  cart.forEach((item: Record<string, unknown>) => {
    delete item.image;
    delete item.product_desc;
    item.product_count = item.product_num;
    delete item.product_num;
  });
  try {
    const { user } = await auth.api.getSession({
      headers: req.headers,
    }) ?? {};
    const userId = user?.id;

    if (!userId) {
      return NextResponse.json({ message: 'unauthorized', status: 401 });
    }

    // MOCK STRIPE SESSION FOR NOW
    // const stripeSession = await stripe.checkout.sessions.create({...});
    const stripeSessionUrl = return_url;
    
    return NextResponse.json({ url: stripeSessionUrl });
  } catch (error) {
    console.log('stripe error', error);
    return new NextResponse('internal server error', { status: 500 });
  }
}
