"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "../shared";

type Aggregate = {
  currency: string;
  _sum: { paidAmount: string | null };
  _count: { _all: number };
  _avg?: { paidAmount: string | null };
};

interface RevenueSummaryProps {
  byCurrency: Aggregate[];
  totalSales: number;
  activeSubscriptions: number;
}

export function RevenueSummary({
  byCurrency,
  totalSales,
  activeSubscriptions,
}: RevenueSummaryProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {["ETB", "USD"].map(currency => {
        const aggregate = byCurrency.find(row => row.currency === currency);
        return (
          <Card key={currency}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">{currency} revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{money(aggregate?._sum.paidAmount ?? 0, currency)}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {aggregate?._count._all ?? 0} sales · Average {money(aggregate?._avg?.paidAmount ?? 0, currency)}
              </p>
            </CardContent>
          </Card>
        );
      })}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground">Paid packages sold</CardTitle>
        </CardHeader>
        <CardContent className="text-2xl font-bold">{totalSales}</CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground">Active subscriptions now</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{activeSubscriptions}</p>
          <p className="mt-2 text-xs text-muted-foreground">Includes Free; across all payment dates</p>
        </CardContent>
      </Card>
    </div>
  );
}
