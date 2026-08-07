import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import prisma from "@/lib/prisma";
import { getB2bCategoryName } from "@/lib/listing-options";

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "??";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

async function loadVerifiedSuppliers() {
  const companies = await prisma.company.findMany({
    where: {
      OR: [
        { isTrustBadge: true },
        { status: "VERIFIED" },
      ],
    },
    select: {
      id: true,
      displayName: true,
      city: true,
      region: true,
      status: true,
      isTrustBadge: true,
      businessTrack: true,
      b2bProducts: {
        where: { status: "APPROVED" },
        select: { categoryId: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      localProducts: {
        where: { status: "APPROVED" },
        select: { category: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: [{ isTrustBadge: "desc" }, { updatedAt: "desc" }],
    take: 30,
  });

  return companies.map((c) => {
    const type = c.b2bProducts[0]
      ? getB2bCategoryName(c.b2bProducts[0].categoryId)
      : c.localProducts[0]?.category || (c.businessTrack === "international_b2b" ? "Agriculture & Farming Tools" : "Verified Supplier");

    return {
      id: c.id,
      name: c.displayName,
      type,
      location: [c.city, c.region].filter(Boolean).join(", ") || "Addis Ababa, Ethiopia",
      initials: getInitials(c.displayName),
      verified: c.status === "VERIFIED",
    };
  });
}

export async function VerifiedSuppliersSection() {
  const suppliers = await loadVerifiedSuppliers();

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden h-full flex flex-col shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
        <h3 className="text-xs font-bold text-slate-900">Verified Suppliers</h3>
        <Link
          href="/marketplace/b2b/suppliers"
          className="text-xs font-bold text-[#15803d] hover:underline"
        >
          View All &rarr;
        </Link>
      </div>

      {/* Supplier List: Internal Scrollable Box */}
      <div className="flex-1 overflow-y-auto max-h-[380px] divide-y divide-slate-100/70 scrollbar-thin scrollbar-thumb-slate-200">
        {suppliers.length === 0 ? (
          <p className="px-4 py-6 text-center text-[11px] text-slate-400">
            New suppliers are joining every week — check back soon.
          </p>
        ) : (
          suppliers.map((supplier) => (
            <Link
              key={supplier.id}
              href={`/company/${supplier.id}`}
              className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/80 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Initials Avatar */}
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f4ea] text-[#15803d] text-xs font-extrabold border border-[#15803d]/20 group-hover:scale-105 transition-transform">
                  {supplier.initials}
                </div>

                {/* Information */}
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 truncate group-hover:text-[#15803d] transition-colors">
                    {supplier.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    {supplier.type}
                  </p>
                  <p className="text-[9.5px] text-slate-400 font-normal truncate">
                    {supplier.location}
                  </p>
                </div>
              </div>

              {/* Verified Badge — only shown for companies actually verified by the platform */}
              {supplier.verified && (
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#e6f4ea] border border-[#15803d]/20 px-2 py-0.5 text-[9px] font-extrabold text-[#15803d]">
                  <ShieldCheck className="h-3 w-3 text-[#15803d]" />
                  Verified
                </span>
              )}
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
