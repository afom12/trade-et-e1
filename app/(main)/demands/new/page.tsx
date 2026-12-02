import { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CreateRfqForm } from "./create-rfq-form";

export const metadata: Metadata = {
  title: "Post Request for Quotation (RFQ) | TradeEthiopia",
  description:
    "Submit custom commodity requirements and receive competitive proforma quotations from verified Ethiopian manufacturers and exporters.",
};

export default function NewDemandPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-24 text-slate-900 dark:text-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "B2B Sourcing", href: "/marketplace/b2b/products" },
            { label: "Post Request for Quotation (RFQ)" },
          ]}
        />

        <CreateRfqForm />
      </div>
    </div>
  );
}
