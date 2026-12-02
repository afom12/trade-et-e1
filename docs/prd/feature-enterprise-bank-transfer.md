# Enterprise Bank Transfer & Proforma Invoices

## Problem

Chapa, Telebirr and other local gateways cap a single transaction at
10,000,000 ETB. High-tier packages, especially USD plans converted to ETB, can
exceed it. Buyers previously saw a translucent error card whose "Enterprise
Wire Invoice" button linked to a `/contact` page that does not exist, so
domestic buyers had no way to pay by wire.

## Flow

1. The buyer starts Chapa checkout. The server prices the purchase in ETB, and
   above the cap it returns `code: CHAPA_LIMIT_EXCEEDED` with the amount.
2. The payment dialog shows how far the total is over the cap and offers the
   routes that can complete the purchase:
   - **Pay by card (Stripe)**: shown only when the package is card-eligible.
     Activates instantly.
   - **Bank transfer with proforma invoice**: shown when a company exists.
   - **Talk to our sales desk**: always shown (phone 9665).
3. Bank transfer → confirm step (optional purchase order number) → **Get
   proforma invoice**. The server files a pending manual-payment request and
   issues a numbered proforma invoice.
4. The success step shows the amount to wire, the payment reason (invoice
   number, copyable) and the official accounts. It links to the printable
   invoice at `/packages/proforma/<id>`, and the buyer gets the invoice by email.
5. The sales desk (email, if configured) and admins (in-app alert) are told to
   expect the wire.
6. When the funds arrive, an admin confirms the pending request with the bank
   reference. The package activates and the approval email is sent.

The pending package card in the seller dashboard now links to the same
proforma invoice ("How to Pay Locally"). It replaces the hardcoded placeholder
bank numbers.

## Rules

- Only company owners and admins can request an invoice.
- One open invoice per company and package. Asking again returns the same
  invoice without new emails.
- A price is held for `PROFORMA_VALIDITY_DAYS` (default 7). After that the
  invoice shows "Price hold expired" and the buyer contacts sales.
- USD plans are wired in ETB at the exchange rate captured when the invoice is
  issued.
- Receiving accounts come from environment config only. With none configured,
  the invoice tells buyers not to wire until sales sends the account.
- The proforma invoice is a quotation, not a tax receipt.

## Other failure states in the same dialog

Permission (owner/admin required), duplicate or pending request, and provider
unavailable each get their own copy and actions (try again, switch provider,
close). Retry is not offered for the cap error because retrying cannot succeed.
