"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";

const products = [
  {
    id: "1",
    name: "BunaTale Coffee",
    subtitle: "Premium Roast",
    price: "ETB 850",
    image: "/images/bunatale-coffee.png",
    href: "/product/bunatale-coffee",
  },
  {
    id: "2",
    name: "Leather Handbag",
    subtitle: "Made in Ethiopia",
    price: "ETB 2,450",
    image: "/images/leather-handbag.png",
    href: "/product/leather-handbag",
  },
  {
    id: "3",
    name: "Natural Honey",
    subtitle: "100% Pure",
    price: "ETB 600",
    image: "/images/natural-honey.png",
    href: "/product/natural-honey",
  },
  {
    id: "4",
    name: "Handwoven Basket",
    subtitle: "Ethiopian Craft",
    price: "ETB 1,200",
    image: "/images/handwoven-basket.png",
    href: "/product/handwoven-basket",
  },
  {
    id: "5",
    name: "Men's Casual Shoes",
    subtitle: "High Quality",
    price: "ETB 1,800",
    image: "/images/casual-shoes.png",
    href: "/product/casual-shoes",
  },
];

export function LatestProductsSection() {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-gray-900">
          Latest B2C Products
        </h3>
        <Link
          href="/marketplace"
          className="text-xs font-semibold text-[#1a6b3c] hover:underline"
        >
          View All →
        </Link>
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 flex-1">
        {products.map((product) => (
          <Link
            key={product.id}
            href={product.href}
            className="group rounded-xl border border-gray-100 bg-white p-2.5 transition-all hover:border-green-200 hover:shadow-md"
          >
            <div className="relative aspect-square overflow-hidden rounded-lg bg-gray-50">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover transition-transform group-hover:scale-105"
                sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 15vw"
              />
            </div>
            <div className="mt-2">
              <p className="text-xs font-semibold text-gray-900 truncate">
                {product.name}
              </p>
              <p className="text-[11px] text-gray-500 truncate">
                {product.subtitle}
              </p>
              <div className="mt-1.5 flex items-center justify-between">
                <p className="text-sm font-bold text-[#f37920]">
                  {product.price}
                </p>
                <button
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:border-green-300 hover:text-[#1a6b3c]"
                  aria-label={`Add ${product.name} to cart`}
                  onClick={(e) => e.preventDefault()}
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Business growth banner */}
      <div className="mt-4 rounded-xl overflow-hidden bg-gradient-to-r from-[#1a6b3c] to-[#0c244b] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h4 className="text-base font-bold text-white">
              Grow Your Business with TradeEthiopia
            </h4>
            <p className="mt-1 text-sm text-white/80">
              Advertise Your Products & Services to Millions
            </p>
          </div>
          <Link
            href="/advertise"
            className="inline-flex items-center justify-center rounded-lg bg-[#f37920] px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#e06a10] whitespace-nowrap"
          >
            Advertise Now →
          </Link>
        </div>
      </div>
    </div>
  );
}
