# File uploads

`POST /api/upload` requires a signed-in session and multipart form data containing `file`. Optional `purpose` is `image` (default) or `document`. Image MIME types are JPEG, PNG and WebP; document uploads also accept PDF. File size must be between 1 byte and 10 MiB.

The server validates the storage configuration and sends files using Appwrite's [chunked upload protocol](https://appwrite.io/docs/apis/rest): at most 5 MiB per request, a consistent file ID, `Content-Range` for larger files, and `X-Appwrite-ID` for subsequent chunks. It validates the final response before returning a view URL.

Success remains `{ success: true, url, fileId }` with status 200. Validation failures return 400; missing sessions return 401. Storage failures return `{ error, code }`:

| Status | Codes | Meaning |
| --- | --- | --- |
| 400 | `STORAGE_FILE_TOO_LARGE`, `STORAGE_FILE_TYPE_UNSUPPORTED` | Bucket rejects the file size or format |
| 503 | `STORAGE_NOT_CONFIGURED`, `STORAGE_CONFIGURATION_ERROR`, `STORAGE_BUSY` | Missing configuration, inaccessible bucket/key, or provider rate limiting |
| 502 | `STORAGE_CONNECTION_FAILED`, `STORAGE_UPLOAD_FAILED`, `STORAGE_INVALID_RESPONSE`, `STORAGE_INCOMPLETE_UPLOAD` | Network failure or unsuccessful/incomplete storage upload |

No provider error body or API key is returned to the browser. Storage failures do not create a product or report a placeholder URL as success.
