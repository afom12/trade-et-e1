# Mobile messages

The mobile navigation Messages tab opens `/messages`, which displays the authenticated user's real buying and selling lead conversations and live reply threads.

The badge is derived from unread replies returned by the lightweight `/api/user/conversations?summary=1` query; no placeholder count is displayed and the full inbox is not downloaded for badge updates. It refreshes when the account becomes available, every 10 seconds while active, when the browser regains focus, and immediately when the Messages page loads or marks a thread read. Counts above 99 display as `99+`.

Opening a conversation loads its persisted replies through the lead replies API. Replies from the counterparty are marked read by the server, and the list and mobile badge are then refreshed.

An open thread renders outgoing messages optimistically and checks for incoming replies every two seconds while the tab is visible. Polling pauses in background tabs and catches up immediately on focus, avoiding permanent background traffic and serverless-incompatible long-lived connections.

On phone-sized screens, `/messages` opens on the conversation list instead of automatically skipping into the first thread. Selecting a conversation adds its lead ID to the URL for refresh-safe deep linking. The thread fills the usable viewport between the global header and safe-area-aware bottom navigation, keeps messages independently scrollable, and leaves the composer reachable. The thread back control returns to the list without a full page reload.

The composer uses mobile-sized touch targets and preserves Enter for multiline text on coarse-pointer devices. Desktop keyboards retain Enter-to-send and Shift+Enter for a new line. Failed inbox requests display a recoverable retry state, while background refreshes preserve the last confirmed conversation list.

The mobile inbox intentionally replaces the global catalog search and the redundant Messages title panel with one dedicated conversation-search toolbar. The generic navbar searchbar is explicitly suppressed on `/messages` (via `showMobileNavSearch` and `!isMessagesPage`), ensuring no duplicate search forms appear across mobile or desktop headers.

### Filter Pills & Quick Controls
- **Full-width Conversation Search**: `Search products, exporters, RFQ...` input with accessible search role and sync action button for live manual refresh.
- **Dedicated Filter Pills**:
  - `All (N)`: Active state styled in dark navy (`bg-slate-900`) with emerald count badge (`bg-[#008751]`).
  - `Unread (N)`: High-visibility pill with crimson unread counter.
  - `🛒 Buying RFQs (N)`: Scoped filter for outbound sourcing requests.
  - `🏪 Selling (N)`: Scoped filter for inbound seller inquiries.
- **Recent Trade Threads Section Header**:
  - `Recent Trade Threads` section title.
  - `✔✔ Mark read` action: Instantly marks unread counts in active threads as read and updates global unread message events.

### Trade Thread Card Metadata & Visual Architecture
- **Counterparty Avatar**: Rounded-corner avatar container with pastel tint and the counterparty's initial, or a coffee cup icon for coffee threads. No verified mark is shown, because conversation data does not carry verification status.
- **Two-Column Header**: Displays counterparty company name with the relative time of the conversation.
- **Reference & Trade Tags**: Displays `BUYING` (blue) or `SELLING` (amber) track pill and an `RFQ #` reference built from the conversation id.
- **Product Title & Message Snippet**: Product subject with the conversation notes as a one-line excerpt, or "Open the conversation to read the latest messages." when there are none.
- **Status Pills & Counters**: Every pill reflects stored data only.
  - `⏱ Awaiting your response`: shown when the thread has unread messages.
  - Otherwise the conversation status: `New`, `Contacted`, `In progress`, `Converted` or `Closed`.
  - Emerald circular badge for unread counts or muted message count indicator when caught up.

Users can remove a conversation from their own inbox. This is a reversible visibility operation: it does not remove the other participant's copy or retained business history. A new incoming message automatically restores the thread. Authenticated repeat inquiries for the same active buyer, supplier, and product reuse the existing thread; closed and converted negotiations start separately.

Existing conversation history remains listed if a messaging entitlement later expires. The thread API continues to enforce whether the user may send a new reply.

### Empty inbox

An inbox with no conversations shows the empty state with shortcuts to the Local, B2B and Global marketplaces. There are no sample or demo threads: the inbox only ever lists the user's real conversations.
