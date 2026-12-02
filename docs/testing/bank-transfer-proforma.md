# Bank Transfer & Proforma Invoice Tests

## Unit (`npm run test:unit`)

- `unit/bank-transfer-proforma.test.ts`
  - account config parsing (valid, missing, invalid JSON or entries) and defaults
  - proforma numbering, ETB conversion for USD plans, price-hold window, stored-rate precedence
  - intake files a request and records `PROFORMA_ISSUED` in one transaction
  - an existing pending request returns its proforma with no duplicate
  - non-owner/admin users get `403`
- `unit/payment-guidance.test.ts`: classification of structured and legacy
  limit errors, permission, pending, network and generic failures.
- `unit/chapa-package-checkout.test.ts`: above the cap, a structured
  `ChapaAmountLimitError` is raised and no payment intent is reserved.

Run unit tests with `DATABASE_URL` pointed at an isolated database, or an
unreachable one. The tests stub Prisma, and a missed stub must fail rather than
reach shared data.

## Manual UAT (isolated database only)

1. Set `BANK_TRANSFER_ACCOUNTS` and `SALES_DESK_EMAIL`.
2. As a company owner, choose a USD plan priced above about 80,000 USD (over
   10M ETB at the default rate) → Chapa. The dialog shows the limit meter and
   three options; no Retry.
3. Bank transfer → enter a PO → Get proforma invoice. Check the success step,
   copy buttons, the printable page (print preview shows only the sheet), and
   that the buyer and sales emails arrived.
4. Repeat step 3: the same invoice number comes back and no new email is sent.
5. As a company MEMBER (not owner/admin), the request gets `403`. As a member
   of another company, the invoice URL returns 404.
6. Approve the request in Package Manager. The invoice page now shows **Paid**.
7. Check the dialog at 375 px width: buttons stack and nothing is clipped.
