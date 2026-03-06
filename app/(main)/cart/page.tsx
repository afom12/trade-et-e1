'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  Trash2, 
  Minus, 
  Plus, 
  ShoppingBag, 
  ChevronRight, 
  Truck, 
  ShieldCheck, 
  ArrowLeft,
  CreditCard,
  Info,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface CartItem {
  cartId: string;
  productId: string;
  skuId: string;
  sku_attr?: string;
  name: string;
  price: string;
  currency: string;
  quantity: number;
  image: string;
  properties: Record<string, string>;
  logistics: any;
  storeName: string;
  addedAt: string;
}

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    const loadCart = () => {
      try {
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
          setCart(JSON.parse(savedCart));
        }
      } catch (e) {
        console.error('Failed to load cart', e);
      } finally {
        setLoading(false);
      }
    };

    loadCart();
    
    // Debug: log cart items to check names
    const checkNames = () => {
      const saved = localStorage.getItem('cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log('Current cart items:', parsed.map((i: any) => ({ cid: i.cartId, name: i.name })));
      }
    };
    checkNames();

    // Listen for storage changes (e.g. from other tabs)
    window.addEventListener('storage', loadCart);
    return () => window.removeEventListener('storage', loadCart);
  }, []);

  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const updateQuantity = (cartId: string, delta: number) => {
    const newCart = cart.map(item => {
      if (item.cartId === cartId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    });
    saveCart(newCart);
  };

  const removeItem = (cartId: string) => {
    const newCart = cart.filter(item => item.cartId !== cartId);
    saveCart(newCart);
    toast({
      title: "Item removed",
      description: "Item has been removed from your cart",
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    setIsCheckoutLoading(true);
    try {
      // Map cart items to the format requested by the DS Order Create API
      // Based on docs: product_id (Number), product_count (Number), sku_attr (String), logistics_service_name, order_memo
      const mappedCartData = cart.map(item => ({
        product_id: parseInt(item.productId),
        sku_attr: (item.sku_attr || item.skuId).toString(),
        product_count: item.quantity,
        logistics_service_name: item.logistics?.service_name || 'Aliexpress Selection Standard',
        order_memo: ''
      }));

      const response = await fetch('/api/ae/place-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cart: JSON.stringify(mappedCartData)
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to place order');
      }

      // Check for AE-level errors in the response
      const aeResult = data.aliexpress_ds_order_create_response?.result;
      if (data.error_response || (aeResult && !aeResult.is_success)) {
        const aeError = data.error_response?.msg || aeResult?.error_msg || 'AliExpress order failed';
        throw new Error(aeError);
      }

      // Success!
      setShowSuccessModal(true);
      // Clear cart
      localStorage.removeItem('cart');
      setCart([]);
      window.dispatchEvent(new Event('cartUpdated'));
      
    } catch (error: any) {
      console.error('Checkout error:', error);
      toast({
        title: "Checkout Failed",
        description: error.message || "An error occurred while placing your order. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  const calculateSubtotal = () => {
    return cart.reduce((acc, item) => acc + (parseFloat(item.price) * item.quantity), 0);
  };

  const calculateShipping = () => {
    return cart.reduce((acc, item) => {
      const freight = item.logistics?.freight?.cent || 0;
      return acc + (freight / 100);
    }, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-40 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen pt-40 bg-slate-50 dark:bg-slate-950 px-4">
        <div className="max-w-2xl mx-auto text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-10 h-10 text-slate-400" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Your cart is empty</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-md mx-auto">
            Looks like you haven't added anything to your cart yet. Explore our global marketplace for amazing deals!
          </p>
          <Link href="/global">
            <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-8 h-12 font-bold transition-all">
              Start Shopping
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = calculateSubtotal();
  const shipping = calculateShipping();
  const total = subtotal + shipping;
  const currency = cart[0]?.currency || 'USD';

  return (
    <div className="min-h-screen pt-40 bg-slate-50 dark:bg-slate-950 pb-20 font-sans">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex items-center gap-4 mb-8">
            <Link href="/global" className="p-2 hover:bg-white dark:hover:bg-slate-900 rounded-full transition-colors">
                <ArrowLeft className="w-6 h-6" />
            </Link>
          <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">Shopping Cart</h1>
          <Badge className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border-none font-bold py-1 px-3">
             {cart.length} {cart.length === 1 ? 'item' : 'items'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Cart Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div 
                key={item.cartId}
                className="group relative bg-white dark:bg-slate-900 rounded-2xl p-4 md:p-6 border border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex flex-col gap-6">
                  {/* Top Section: Image + Info */}
                  <div className="flex flex-col sm:flex-row gap-6">
                    {/* Image Area */}
                    <Link 
                      href={`/global/product/${item.productId}`}
                      className="relative w-full sm:w-32 h-32 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 shrink-0 group/img"
                    >
                      <Image src={item.image} alt={item.name} fill className="object-cover transition-transform group-hover/img:scale-105" />
                    </Link>

                    {/* Info Area */}
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <Link href={`/global/product/${item.productId}`} className="block group/link">
                            <h3 className="font-bold text-slate-900 dark:text-white group-hover/link:text-indigo-600 transition-colors line-clamp-2 leading-snug">
                              {item.name || 'Product'}
                            </h3>
                          </Link>
                          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                            SKU: <span className="text-slate-500 font-medium">{item.skuId}</span>
                          </p>
                        </div>
                        
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            removeItem(item.cartId);
                          }}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-all"
                          title="Remove from cart"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 text-[12px]">
                        {Object.entries(item.properties).map(([key, value]) => (
                          <span key={key} className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md text-slate-600 dark:text-slate-400 font-medium border border-slate-200/50 dark:border-slate-700/50">
                            {key}: {value}
                          </span>
                        ))}
                      </div>
                      
                      {item.logistics && (
                        <div className="flex items-center gap-2 text-[11px] text-green-600 font-bold bg-green-50 dark:bg-green-900/10 w-fit px-2.5 py-1 rounded-lg border border-green-100 dark:border-green-900/20">
                            <Truck className="w-3.5 h-3.5" />
                            {item.logistics.service_name} • {item.logistics.estimated_delivery_time} days
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Section: Price + Quantity */}
                  <div className="flex items-center justify-between pt-4 border-t border-slate-50 dark:border-slate-800/50">
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Price per unit</p>
                      <p className="text-xl font-black text-slate-900 dark:text-white">
                        {item.currency}{item.price}
                      </p>
                    </div>

                    <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-800 h-10 shadow-sm">
                      <button 
                          onClick={() => updateQuantity(item.cartId, -1)}
                          className="px-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center font-bold text-sm border-x border-slate-100 dark:border-slate-800">
                          {item.quantity}
                      </span>
                      <button 
                          onClick={() => updateQuantity(item.cartId, 1)}
                          className="px-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-100 dark:border-slate-800 shadow-sm sticky top-40">
              <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6">Order Summary</h2>
              
              <div className="space-y-4 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Subtotal</span>
                  <span className="font-bold text-slate-900 dark:text-white">{currency}{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Estimated Shipping</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {shipping > 0 ? `${currency}${shipping.toFixed(2)}` : 'Calculated at next step'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Tax</span>
                  <Badge variant="outline" className="text-[10px] uppercase font-bold text-slate-400 border-slate-200">Excluded</Badge>
                </div>
                
                <Separator className="bg-slate-100 dark:bg-slate-800 my-4" />
                
                <div className="flex justify-between items-end">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">Total</span>
                  <div className="text-right">
                    <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 leading-none">
                      {currency}{total.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">Inclusive of estimated shipping</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-4">
                <Button 
                  onClick={handleCheckout}
                  disabled={isCheckoutLoading}
                  className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-lg transition-all shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95 group relative overflow-hidden"
                >
                  {isCheckoutLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </div>
                  ) : (
                    <>
                      Proceed to Checkout
                      <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </Button>
                
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                        <ShieldCheck className="w-5 h-5 text-green-500 mb-1" />
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Protection</span>
                    </div>
                    <div className="flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                        <CreditCard className="w-5 h-5 text-indigo-500 mb-1" />
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Secure Pay</span>
                    </div>
                </div>
              </div>

              <div className="mt-8">
                <div className="p-4 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/20">
                  <div className="flex gap-3">
                    <Info className="w-5 h-5 text-amber-500 shrink-0" />
                    <p className="text-[11px] text-amber-800 dark:text-amber-200 font-medium leading-relaxed">
                      Shipping times depend on the selected carrier and origin region. Customs processing may apply upon arrival.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      {/* Success Confirmation Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-300">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Order Placed!</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
              Your global order has been placed successfully. You can track your shipment status in your dashboard.
            </p>
            <div className="space-y-3">
              <Button 
                onClick={() => router.push('/global')}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl h-12 font-bold transition-all"
              >
                Return to Marketplace
              </Button>
              <Button 
                variant="ghost"
                onClick={() => router.push('/dashboard')}
                className="w-full text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold"
              >
                Go to Dashboard
              </Button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
