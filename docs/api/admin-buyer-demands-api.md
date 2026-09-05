# Admin Buyer Demands & Supplier Responses API

## Overview
The Admin Buyer Demands API enables admins to moderate, approve, reject, edit, close, delete, and post buyer sourcing requests (RFQs) across Global B2B Export, Ethio Wholesale, and Africa trade channels. It also returns all supplier quotes/proposals and buyer interaction states.

## Endpoints

### 1. `GET /api/admin/demands`
Fetch buyer demands with supplier response quotes and channel segmentation.

- **Query Parameters**:
  - `status`: `"ALL" | "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "CLOSED"` (default: `PENDING_REVIEW`)
  - `track`: `"international_b2b" | "local_ecommerce"` (optional)
- **Response Format**:
  ```json
  {
    "demands": [
      {
        "id": "cuid...",
        "title": "500 Tons Yirgacheffe Coffee",
        "description": "...",
        "quantity": "500 Tons",
        "budget": "$2,800 / Ton",
        "destination": "Djibouti Port",
        "status": "APPROVED",
        "track": "international_b2b",
        "contactRequests": [
          {
            "id": "cuid...",
            "message": "We can fulfill 500 Tons Grade 1 FOB Djibouti...",
            "status": "PENDING",
            "createdAt": "2026-09-03T...",
            "company": {
              "id": "...",
              "displayName": "Oromia Coffee Farmers Coop",
              "legalName": "OCFCU Ltd",
              "phone": "+251911...",
              "email": "sales@...",
              "city": "Addis Ababa",
              "businessTrack": "INTERNATIONAL_B2B"
            },
            "user": {
              "id": "...",
              "name": "Supplier Rep",
              "email": "rep@..."
            }
          }
        ]
      }
    ],
    "counts": {
      "PENDING_REVIEW": 2,
      "APPROVED": 14,
      "REJECTED": 1,
      "CLOSED": 5
    }
  }
  ```

### 2. `POST /api/admin/demands`
Allows administrators to directly post a buyer sourcing demand / RFQ onto the marketplace.

- **Request Body**:
  - `title` (string, required): Sourcing title
  - `quantity` (string, required): Quantity or volume required
  - `contactName` (string, required): Verified contact person
  - `contactPhone` (string, required): Direct contact phone number
  - `contactEmail` (string, optional): Email
  - `track` (`"international_b2b" | "local_ecommerce"`): Trade channel
  - `category` (string, optional): Product category
  - `budget` (string, optional): Target price / budget
  - `destination` (string, optional): Destination port or delivery city
  - `description` (string, optional): Procurement specifications
  - `durationDays` (number, default: 30): Validity window before expiration
  - `maxResponders` (number, default: 10): Maximum quotes/supplier inquiries
  - `publishDirectly` (boolean, default: true): Whether to approve live immediately or save to pending queue

### 3. `PATCH /api/admin/demands`
Supports lifecycle moderation, full field editing, and bulk batch actions:

- **Single Moderation Action**:
  - `id` (string, required)
  - `action`: `"APPROVE" | "REJECT" | "CLOSE" | "PENDING_REVIEW"`
  - `moderationNote` (string, optional): Reason returned to buyer upon rejection
  - `maxResponders` (number, optional)

- **Bulk Moderation Action**:
  - `ids` (string[], required): Array of demand IDs
  - `action`: `"APPROVE" | "REJECT" | "CLOSE" | "PENDING_REVIEW"`
  - `moderationNote` (string, optional)
  - Response: `{ "success": true, "count": 5, "status": "APPROVED" }`

- **Full Edit Mode**:
  - `id`, `title`, `description`, `category`, `quantity`, `budget`, `destination`, `contactName`, `contactPhone`, `contactEmail`, `track`, `status`, `expiresAt`.

### 4. `DELETE /api/admin/demands`
Permanently deletes single or batch demand listings along with their contact request records.

- **Query Parameters**:
  - `id`: single demand ID (e.g. `?id=cuid...`)
  - `ids`: comma-separated demand IDs for bulk deletion (e.g. `?ids=cuid1,cuid2,cuid3`)
- **Response**: `{ "success": true, "count": 3 }`

