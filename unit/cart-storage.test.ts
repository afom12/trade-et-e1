import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getCartItemCount, parseStoredCart } from '../lib/cart-storage';

describe('cart storage parser', () => {
  it('returns an empty cart for non-array storage payloads', () => {
    assert.deepEqual(parseStoredCart(JSON.stringify({ items: [] })), []);
    assert.deepEqual(parseStoredCart('not json'), []);
    assert.deepEqual(parseStoredCart(null), []);
  });

  it('normalizes valid cart items and drops invalid rows', () => {
    const cart = parseStoredCart(JSON.stringify([
      { cartId: 'c1', productId: 123, skuId: 456, quantity: 0, properties: { Color: 'Red' } },
      { productId: 'missing-cart-id', skuId: 'sku' },
    ]));

    assert.equal(cart.length, 1);
    assert.equal(cart[0].productId, '123');
    assert.equal(cart[0].skuId, '456');
    assert.equal(cart[0].quantity, 1);
    assert.deepEqual(cart[0].properties, { Color: 'Red' });
  });

  it('counts total item quantities', () => {
    const cart = parseStoredCart(JSON.stringify([
      { cartId: 'c1', productId: 'p1', skuId: 's1', quantity: 2 },
      { cartId: 'c2', productId: 'p2', skuId: 's2', quantity: 3 },
    ]));

    assert.equal(getCartItemCount(cart), 5);
  });
});
