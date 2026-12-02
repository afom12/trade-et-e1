"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Marketplace } from "@/lib/new-pkgcontroller/policy";
import { marketNames, money, tableClass } from "../shared";

interface MarketplaceSalesRow {
  marketplaces: Marketplace[];
  currency: string;
  _sum: { paidAmount: string | null };
  _count: { _all: number };
}

interface SalesByMarketplaceProps {
  rows: MarketplaceSalesRow[];
}

export function SalesByMarketplace({ rows }: SalesByMarketplaceProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sales by marketplace coverage</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr>
              <th>Marketplaces</th>
              <th>Sales</th>
              <th>Revenue</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <td>{row.marketplaces.map(m => marketNames[m]).join(", ")}</td>
                <td>{row._count._all}</td>
                <td className="whitespace-nowrap">{money(row._sum.paidAmount, row.currency)}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={3} className="text-center text-muted-foreground">
                  No marketplace sales in this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted-foreground">A multi-marketplace bundle counts as one sale.</p>
      </CardContent>
    </Card>
  );
}
