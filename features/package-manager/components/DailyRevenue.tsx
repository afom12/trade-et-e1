"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "../shared";

interface DailyRevenueRow {
  date: string;
  currency: string;
  revenue: string;
  sales: number;
}

interface DailyRevenueProps {
  daily: DailyRevenueRow[];
}

export function DailyRevenue({ daily }: DailyRevenueProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Daily revenue</CardTitle>
      </CardHeader>
      <CardContent>
        {!daily.length ? (
          <p className="text-sm text-muted-foreground">No payments recorded in this period.</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {["ETB", "USD"].map(currency => {
              const days = daily.filter(day => day.currency === currency);
              const max = Math.max(1, ...days.map(day => Number(day.revenue)));
              return (
                <div key={currency}>
                  <h3 className="mb-3 text-sm font-semibold">{currency}</h3>
                  <div className="max-h-72 space-y-3 overflow-y-auto pr-2">
                    {days.map(day => (
                      <div key={day.date} className="text-xs">
                        <div className="mb-1 flex justify-between gap-2">
                          <span>
                            {day.date} · {day.sales} sales
                          </span>
                          <strong>{money(day.revenue, currency)}</strong>
                        </div>
                        <div aria-hidden="true" className="h-2 rounded bg-muted">
                          <div
                            className="h-full rounded bg-emerald-600"
                            style={{ width: `${(Number(day.revenue) / max) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                    {!days.length && <p className="text-sm text-muted-foreground">No {currency} payments.</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
