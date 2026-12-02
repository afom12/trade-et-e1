"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { GlobalSellerProduct } from "@/lib/global-seller-products";

/**
 * Global Market section for posts from TradeEthiopia sellers holding a live
 * Global Market package. Renders nothing until there is at least one post.
 */
export function GlobalSellerProducts() {
  const [products, setProducts] = useState<GlobalSellerProduct[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/marketplace/global/seller-products", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setProducts(Array.isArray(data?.products) ? data.products : []))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (products.length === 0) return null;

  return (
    <section aria-labelledby="global-seller-products-heading" className="border-b border-slate-200/80 bg-white py-10">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">From Ethiopian suppliers</p>
            <h2 id="global-seller-products-heading" className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Export-ready products on Global Market
            </h2>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {products.map((product) => (
            <li key={product.id}>
              <Link
                href={product.href}
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- remote seller images from mixed hosts */}
                <img src={product.image} alt={product.title} loading="lazy" className="aspect-square w-full bg-slate-100 object-cover" />
                <div className="flex flex-1 flex-col p-3">
                  <p className="line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-emerald-700">{product.title}</p>
                  <p className="mt-1 text-sm font-bold text-emerald-700">{product.price}</p>
                  {product.moq && <p className="text-xs text-slate-500">MOQ: {product.moq}</p>}
                  <p className="mt-auto flex items-center gap-1 pt-2 text-xs text-slate-500">
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                    <span className="truncate">
                      {product.flag} {product.seller}
                    </span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
