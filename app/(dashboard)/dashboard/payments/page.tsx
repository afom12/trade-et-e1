import { Suspense } from "react";
import { ChapaPaymentsAdmin } from "./chapa-payments-admin";

export const metadata = { title: "Payments | TradeEthiopia Admin" };

export default function PaymentsPage() {
  // The dashboard layout enforces admin authentication on the server.
  // Suspense is required because the ledger reads the `?status=` search param.
  return (
    <Suspense>
      <ChapaPaymentsAdmin />
    </Suspense>
  );
}
