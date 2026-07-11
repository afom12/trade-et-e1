import Link from "next/link";
import { MapPin, ShieldCheck } from "lucide-react";

const suppliers = [
  {
    id: "1",
    name: "Ethio Green Exporters PLC",
    type: "Coffee Exporter",
    location: "Addis Ababa, Ethiopia",
    verified: true,
  },
  {
    id: "2",
    name: "Habesha Manufacturing",
    type: "Textile & Apparel",
    location: "Dire Dawa, Ethiopia",
    verified: true,
  },
  {
    id: "3",
    name: "Ethio Construction Materials",
    type: "Building & Construction",
    location: "Adama, Ethiopia",
    verified: true,
  },
  {
    id: "4",
    name: "Abyssinia Trading PLC",
    type: "General Trading",
    location: "Mekelle, Ethiopia",
    verified: true,
  },
];

export function VerifiedSuppliersSection() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-bold text-gray-900">Verified Suppliers</h3>
        <Link
          href="/suppliers"
          className="text-xs font-semibold text-[#1a6b3c] hover:underline"
        >
          View All →
        </Link>
      </div>

      {/* Supplier list */}
      <div className="flex-1 divide-y divide-gray-50">
        {suppliers.map((supplier) => (
          <Link
            key={supplier.id}
            href={`/supplier/${supplier.id}`}
            className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-gray-50"
          >
            {/* Logo placeholder */}
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#e8f5ed] text-[#1a6b3c] text-sm font-bold">
              {supplier.name
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {supplier.name}
                  </p>
                  <p className="text-xs text-gray-500">{supplier.type}</p>
                </div>
                {supplier.verified && (
                  <span className="flex-shrink-0 inline-flex items-center gap-1 rounded-full bg-[#e8f5ed] px-2 py-0.5 text-[10px] font-semibold text-[#1a6b3c]">
                    <ShieldCheck className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-400">
                <MapPin className="h-3 w-3" />
                {supplier.location}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
