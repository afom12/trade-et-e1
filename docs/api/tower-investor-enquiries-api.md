# Tower investor enquiries API

## Public submission

`POST /api/investment-opportunities/tradethiopia-tower/enquiries` accepts JSON without a page-enable environment flag. Required values are validated by `towerInvestorEnquirySchema`. Successful responses return HTTP 201 and a reference ID. The endpoint permits four submissions per request identity per fifteen minutes.

## Admin endpoints

- `GET /api/admin/tower-investors?status=&category=&q=` returns up to 500 matching enquiries and status counts.
- `PATCH /api/admin/tower-investors/:enquiryId` updates status, assignment, ISO follow-up timestamp, or internal notes.

Both endpoints require the existing server-side administrator guard. CSV export is created in the authenticated browser from the filtered result set.
