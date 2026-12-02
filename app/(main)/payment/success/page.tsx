import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { requireAuthPage } from "@/lib/require-auth";
import { chapaTransactionReferenceSchema } from "@/lib/payments/chapa";
import { loadChapaReceipt } from "@/lib/payments/chapa/receipt";
import { formatPackagePrice } from "@/lib/seller-package-cart";
import { PaymentReceiptActions } from "@/components/payment-receipt-actions";

export const dynamic = "force-dynamic";

type PageProps = { searchParams?: Promise<{ ref?: string }> };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

/** Receipt and next step after a Chapa payment. */
export default async function PaymentSuccessPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const parsed = chapaTransactionReferenceSchema.safeParse(params?.ref);
  if (!parsed.success) redirect("/mydashboard");
  const session = await requireAuthPage(`/payment/success?ref=${encodeURIComponent(parsed.data)}`);
  const receipt = await loadChapaReceipt(parsed.data, session.user.id);
  if (!receipt) redirect("/mydashboard");
  // Not paid: back through the return route, which shows the payment step again.
  if (receipt.state === "unpaid") redirect(`/api/payments/chapa/return/${encodeURIComponent(receipt.reference)}`);

  const paid = receipt.state === "paid";
  const pending = receipt.state === "pending";
  const rows: Array<[string, string | null]> = [
    ["Amount", formatPackagePrice(receipt.amount, receipt.currency)],
    ["Paid with", "Chapa"],
    ["Date", receipt.paidAt ? dateFormat.format(receipt.paidAt) : null],
    ["Reference", receipt.reference],
    ["Chapa reference", receipt.providerReference],
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-24 pt-6 sm:pt-8 dark:bg-slate-950 print:bg-white print:pt-6">
      <div className="mx-auto max-w-lg">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className={`px-6 pb-6 pt-8 text-center ${paid ? "bg-emerald-50 dark:bg-emerald-950/30" : "bg-amber-50 dark:bg-amber-950/30"}`}>
            {paid ? (
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" aria-hidden />
            ) : (
              <Clock className={`mx-auto h-14 w-14 text-amber-600 ${pending ? "animate-pulse" : ""}`} aria-hidden />
            )}
            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
              {paid ? "Payment successful" : pending ? "Confirming your payment…" : "Payment received"}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {paid
                ? "Thank you. Your receipt is below."
                : pending
                  ? "Chapa is confirming your payment. This usually takes a few seconds."
                  : "Our team is confirming it and will activate your packages shortly. You won't be charged again."}
            </p>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {formatPackagePrice(receipt.amount, receipt.currency)}
            </p>
          </div>

          <div className="space-y-5 px-6 py-6">
            {receipt.items.length ? (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Packages</h2>
                <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {receipt.items.map((item) => (
                    <li key={item.name} className="px-4 py-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.name}</p>
                      {item.detail ? <p className="text-xs text-slate-500">{item.detail}</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-950/50">
              {rows.filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="break-all text-right font-medium text-slate-900 dark:text-white">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-3 print:hidden">
              {paid ? (
                <Link
                  href={receipt.next.href}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#005a36] px-5 text-sm font-bold text-white hover:bg-[#00472b]"
                >
                  {receipt.next.label} <ArrowRight className="h-4 w-4" />
                </Link>
              ) : !pending ? (
                <Link
                  href="/mydashboard"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#005a36] px-5 text-sm font-bold text-white hover:bg-[#00472b]"
                >
                  Go to my dashboard
                </Link>
              ) : null}
              <PaymentReceiptActions pending={pending} />
            </div>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
              Paid securely through Chapa · TradeEthiopia
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
