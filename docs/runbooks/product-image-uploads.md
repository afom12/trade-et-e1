# Product image upload troubleshooting

Set server-side `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_API_KEY`, and `APPWRITE_BUCKET_ID`, then restart the development server after configuration changes. The API key needs `files.write`. Keep credentials out of source control. Project and bucket IDs are required; the route does not fall back to an unrelated hardcoded project/bucket.

The bucket must accept JPEG, PNG and WebP (plus PDF when used for verification documents), allow the intended file size, and have the appropriate read permissions for product image URLs. Do not broaden document permissions to troubleshoot product images.

The upload toast shows the API error. For 401, sign in again. For a size/type error, choose a supported smaller image. For storage configuration errors, check project/bucket IDs, API key scope and expiry. For connection failures, inspect server network access and trusted TLS configuration. Server logs report a storage error code without raw provider responses or credentials.

Large uploads use sequential 5 MiB chunks with a 30-second timeout per request. Failed uploads can be retried; successful photos from a batch stay selected. An interrupted provider upload may leave an incomplete storage file; no product is created for it. Use the provider's administrative tools to inspect such files separately.
