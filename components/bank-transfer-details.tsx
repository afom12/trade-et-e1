"use client";

import { useState } from "react";
import { Check, Copy, Landmark, Mail, Phone } from "lucide-react";
import type { Proforma } from "@/lib/payments/bank-transfer/proforma";

export function formatMoney(amount: number, currency: string) {
  return `${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

/** Inline value with a one-tap copy button; copying account numbers by hand causes failed wires. */
export function CopyValue({ value, label, mono = true }: { value: string; label: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        });
      }}
      aria-label={`Copy ${label}`}
      className="group inline-flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 -mx-1.5 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:bg-white/10 print:hover:bg-transparent"
    >
      <span className={`break-all font-semibold text-slate-900 dark:text-white ${mono ? "font-mono tracking-tight" : ""}`}>{value}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 print:hidden" aria-hidden />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400 opacity-70 transition-opacity group-hover:opacity-100 print:hidden" aria-hidden />
      )}
      <span className="sr-only" aria-live="polite">{copied ? "Copied" : ""}</span>
    </button>
  );
}

/** Official receiving accounts, or the sales desk when none is configured. */
export function BankAccountList({ payment }: { payment: Proforma["payment"] }) {
  if (payment.accounts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600 dark:border-white/15 dark:bg-white/[0.03] dark:text-slate-300">
        <p className="font-semibold text-slate-900 dark:text-white">Receiving account sent by our sales desk</p>
        <p className="mt-1">
          Our team will send the official account with a stamped invoice. Please don&apos;t wire funds before you receive it.
        </p>
        <SalesDeskContacts payment={payment} className="mt-3" />
      </div>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {payment.accounts.map(account => (
        <li
          key={`${account.bankName}-${account.accountNumber}`}
          className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[0.03] print:break-inside-avoid"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Landmark className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{account.bankName}</p>
              {account.branch && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{account.branch}</p>}
            </div>
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
              {account.currency}
            </span>
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Account number</dt>
              <dd><CopyValue value={account.accountNumber} label="account number" /></dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Account name</dt>
              <dd className="text-right font-medium text-slate-800 dark:text-slate-200">{account.accountName}</dd>
            </div>
            {account.swiftCode && (
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">SWIFT</dt>
                <dd><CopyValue value={account.swiftCode} label="SWIFT code" /></dd>
              </div>
            )}
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function SalesDeskContacts({ payment, className = "" }: { payment: Proforma["payment"]; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1.5 text-sm ${className}`}>
      <a href={`tel:${payment.salesPhone}`} className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline dark:text-emerald-300">
        <Phone className="h-3.5 w-3.5" aria-hidden /> Sales desk {payment.salesPhone}
      </a>
      {payment.salesEmail && (
        <a href={`mailto:${payment.salesEmail}`} className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline dark:text-emerald-300">
          <Mail className="h-3.5 w-3.5" aria-hidden /> {payment.salesEmail}
        </a>
      )}
    </div>
  );
}
