import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, FileText, Send, XCircle } from "lucide-react";
import { requireAuthPage } from "@/lib/require-auth";
import { getProformaForUser, proformaPath, type Proforma } from "@/lib/payments/bank-transfer/proforma";
import { BankAccountList, CopyValue, SalesDeskContacts, formatMoney } from "@/components/bank-transfer-details";
import { PrintInvoiceButton } from "./print-button";

export const metadata: Metadata = {
  title: "Proforma invoice | TradeEthiopia",
  robots: { index: false, follow: false },
};

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en-US", { dateStyle: "long" });

function statusOf(proforma: Proforma) {
  if (proforma.status === "ACTIVE") {
    return { label: "Paid", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300", Icon: CheckCircle2 };
  }
  if (proforma.status === "PENDING") {
    return new Date(proforma.validUntil) < new Date()
      ? { label: "Price hold expired", tone: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300", Icon: Clock3 }
      : { label: "Awaiting payment", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300", Icon: Clock3 };
  }
  return { label: "Cancelled", tone: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300", Icon: XCircle };
}

export default async function ProformaInvoicePage({ params }: { params: Promise<{ subscriptionId: string }> }) {
  const { subscriptionId } = await params;
  const session = await requireAuthPage(proformaPath(subscriptionId));
  const proforma = await getProformaForUser(subscriptionId, session.user.id);
  if (!proforma) notFound();

  const status = statusOf(proforma);
  const backHref = proforma.source === "manager" ? "/mydashboard/seller/packages" : "/packages";

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 dark:bg-slate-950 sm:py-10 print:bg-white print:p-0">
      {/* Print only the invoice sheet, not the site chrome around it. */}
      <style>{`@media print {
        body * { visibility: hidden; }
        #proforma-sheet, #proforma-sheet * { visibility: visible; }
        #proforma-sheet { position: absolute; inset: 0; box-shadow: none; border: 0; }
        @page { margin: 14mm; }
      }`}</style>

      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to packages
          </Link>
          <PrintInvoiceButton />
        </div>

        <article
          id="proforma-sheet"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900"
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-[#0c244b] px-6 py-6 text-white sm:px-8 print:bg-white print:text-slate-900">
            <div>
              <p className="text-lg font-bold tracking-tight">
                Trade<span className="text-emerald-400 print:text-emerald-700">Ethiopia</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-300 print:text-slate-500">
                {proforma.seller.legalName}
                {proforma.seller.tin ? ` · TIN ${proforma.seller.tin}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300 print:text-emerald-700">Proforma invoice</p>
              <p className="mt-1 font-mono text-lg font-bold">{proforma.number}</p>
              <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.tone}`}>
                <status.Icon className="h-3.5 w-3.5" aria-hidden /> {status.label}
              </span>
            </div>
          </header>

          <div className="space-y-8 px-6 py-6 sm:px-8 sm:py-8">
            <section className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Billed to</h2>
                <p className="mt-1.5 font-semibold text-slate-900 dark:text-white">{proforma.billTo.legalName}</p>
                <div className="mt-1 space-y-0.5 text-sm text-slate-600 dark:text-slate-300">
                  {proforma.billTo.tin && <p>TIN {proforma.billTo.tin}</p>}
                  {proforma.billTo.address && <p>{proforma.billTo.address}</p>}
                  {proforma.billTo.email && <p>{proforma.billTo.email}</p>}
                  {proforma.billTo.phone && <p>{proforma.billTo.phone}</p>}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:text-right">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Issued</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{dateLabel(proforma.issuedAt)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Price held until</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{dateLabel(proforma.validUntil)}</dd>
                </div>
                {proforma.purchaseOrder && (
                  <div className="col-span-2">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Purchase order</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{proforma.purchaseOrder}</dd>
                  </div>
                )}
              </dl>
            </section>

            <section>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                <table className="w-full min-w-[440px] text-sm">
                  <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-semibold">Description</th>
                      <th scope="col" className="px-4 py-2.5 text-center font-semibold">Qty</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-slate-200 dark:border-white/10">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">{proforma.item.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{proforma.item.description}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center text-slate-700 dark:text-slate-300">{proforma.item.quantity}</td>
                      <td className="px-4 py-3.5 text-right font-medium tabular-nums text-slate-900 dark:text-white">
                        {formatMoney(proforma.item.unitPrice, proforma.item.currency)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-4 ml-auto w-full max-w-xs space-y-2 text-sm">
                <div className="flex justify-between gap-4 border-b border-slate-200 pb-2 dark:border-white/10">
                  <span className="font-semibold text-slate-900 dark:text-white">Total due</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">{formatMoney(proforma.total.amount, proforma.total.currency)}</span>
                </div>
                {proforma.etbEquivalent && (
                  <div className="flex justify-between gap-4 rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-500/10">
                    <span className="text-emerald-900 dark:text-emerald-200">
                      Wire in ETB
                      <span className="block text-[11px] text-emerald-700/80 dark:text-emerald-300/70">
                        at {proforma.etbEquivalent.exchangeRate.toLocaleString("en-US")} ETB / USD
                      </span>
                    </span>
                    <span className="font-bold tabular-nums text-emerald-900 dark:text-emerald-200">{formatMoney(proforma.etbEquivalent.amount, "ETB")}</span>
                  </div>
                )}
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">How to pay</h2>
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm dark:border-amber-500/30 dark:bg-amber-500/10">
                  <span className="text-amber-900 dark:text-amber-200">Payment reason: </span>
                  <CopyValue value={proforma.payment.reference} label="payment reference" />
                </div>
              </div>
              <BankAccountList payment={proforma.payment} />
              <ol className="grid gap-3 sm:grid-cols-3">
                {[
                  { Icon: FileText, title: "Wire the full amount", text: "Quote the invoice number as the payment reason so we can match it." },
                  { Icon: Send, title: "Share the bank slip", text: "Reply to the invoice email with your transfer receipt." },
                  { Icon: CheckCircle2, title: "We activate your package", text: "Usually within one business day of the funds arriving." },
                ].map(({ Icon, title, text }, index) => (
                  <li key={title} className="rounded-xl bg-slate-50 p-4 dark:bg-white/[0.03] print:break-inside-avoid">
                    <span className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <Icon className="h-4 w-4" aria-hidden /> Step {index + 1}
                    </span>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
                  </li>
                ))}
              </ol>
            </section>

            <footer className="space-y-2 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500 dark:border-white/10 dark:text-slate-400">
              <p>
                This proforma invoice is a quotation, not a tax receipt. A final invoice is issued once payment is confirmed.
                Prices are held until {dateLabel(proforma.validUntil)}; after that, contact our sales desk for a refreshed quote.
              </p>
              <SalesDeskContacts payment={proforma.payment} />
            </footer>
          </div>
        </article>
      </div>
    </main>
  );
}
