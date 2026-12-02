"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintInvoiceButton() {
  return (
    <Button type="button" onClick={() => window.print()} className="gap-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
      <Printer className="h-4 w-4" aria-hidden /> Print or save as PDF
    </Button>
  );
}
