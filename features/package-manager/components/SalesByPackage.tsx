"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money, tableClass } from "../shared";

interface PackageSalesRow {
  planId: string;
  planName: string;
  currency: string;
  _sum: { paidAmount: string | null };
  _count: { _all: number };
}

interface SalesByPackageProps {
  rows: PackageSalesRow[];
}

export function SalesByPackage({ rows }: SalesByPackageProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sales by package</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr>
              <th>Package</th>
              <th>Sales</th>
              <th>Revenue</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={`${row.planId}-${i}`}>
                <td>{row.planName}</td>
                <td>{row._count._all}</td>
                <td className="whitespace-nowrap">{money(row._sum.paidAmount, row.currency)}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={3} className="text-center text-muted-foreground">
                  No paid sales in this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
