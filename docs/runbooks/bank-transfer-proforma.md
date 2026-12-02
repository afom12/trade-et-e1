# Bank Transfer & Proforma Invoices

## Configuration (per environment, never committed)

| Variable | Required | Purpose |
| --- | --- | --- |
| `BANK_TRANSFER_ACCOUNTS` | Yes, before go-live | JSON array of official receiving accounts, max 6. |
| `SALES_DESK_EMAIL` | Recommended | Receives a notice for each issued proforma and is the reply-to on buyer emails. |
| `SALES_DESK_PHONE` | No (default `9665`) | Shown on invoices. |
| `PROFORMA_VALIDITY_DAYS` | No (default `7`, max 90) | Price-hold window. |
| `INVOICE_SELLER_LEGAL_NAME` | Recommended | Seller name on invoices (default `TradeEthiopia`). |
| `INVOICE_SELLER_TIN` | Recommended | Seller TIN on invoices. |

Example:

```
BANK_TRANSFER_ACCOUNTS=[{"bankName":"Commercial Bank of Ethiopia","accountName":"<legal account name>","accountNumber":"<number>","branch":"<branch>","swiftCode":"CBETETAA","currency":"ETB"}]
```

Invalid JSON or an invalid entry is logged (`[bank-transfer] BANK_TRANSFER_ACCOUNTS is invalid`)
and treated as "no accounts". Invoices then tell buyers to wait for the sales
desk to send the account, so a bad config never shows a wrong account number.
Finance must verify the values before they are set in production.

## Confirming a wire

1. Match the incoming transfer by its payment reason: the proforma number
   `PF-YYYYMMDD-XXXXXXXX`. The last 8 characters are the end of the subscription id.
2. Open the pending request: Package Manager → Requests (plans) or admin packages
   (legacy). The admin alert links there.
3. Approve with the bank reference and the received amount. This activates the
   package and emails the buyer.
4. If the amount is short or the price hold expired, reject with a note, or ask
   sales to issue a fresh invoice. The buyer can request a new one after the old
   request is closed.

## Troubleshooting

- **Buyer gets 409**: an overlapping request (often an abandoned card checkout)
  is pending for the same marketplace. Cancel or let it expire, then retry.
- **No buyer email**: SMTP is not configured or failed. Check logs for
  `[email:bank-transfer.proforma]`. The invoice is still available at
  `/packages/proforma/<subscriptionId>`.
- **Proforma history**: query `new_pkg_events` where `action = 'PROFORMA_ISSUED'`
  (read-only).

No schema change. The feature adds a new `NewPkgEvent.action` value and reuses
existing PENDING subscription rows. No migration is needed.
