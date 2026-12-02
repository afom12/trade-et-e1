# Admin product marketplace transfer

Administrators can select **Move / Copy** from a product row in Product Management, choose another marketplace, review destination-specific values, and confirm the transfer.

- Move publishes the destination and archives the old listing only after every operation succeeds.
- Copy publishes a separate destination listing and keeps the source active.
- Local B2C and Local B2B track moves retain the same listing URL and engagement records.
- Cross-marketplace transfers preserve available product images, ownership/contact context, and create a permanent audit record.
- Missing mandatory contact, image, country, country code, or seller information is reported before any data is changed.

The workflow is restricted to administrators and deliberately provides no delete behavior.
If the administrator's session expires while the transfer dialog is open, the interface redirects to the admin login instead of exposing a raw API authorization error.
