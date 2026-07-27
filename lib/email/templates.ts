/**
 * HTML for the app's transactional emails.
 *
 * Deliberately plain, table-free, inline-styled markup: email clients strip
 * <style> blocks and most modern CSS, so anything fancier renders unreliably.
 */

const BRAND_GREEN = "#16a34a";
const NAVY = "#0c244b";

function baseUrl() {
  return process.env.NEXT_BASE_URL ?? process.env.BETTER_AUTH_URL ?? "https://tradethiopia.com";
}

/** Escapes user-supplied values so they can't inject markup into the email. */
function esc(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shell(opts: { heading: string; intro: string; body: string; ctaLabel?: string; ctaHref?: string }) {
  const cta =
    opts.ctaLabel && opts.ctaHref
      ? `<p style="margin:28px 0 8px;">
           <a href="${opts.ctaHref}" style="display:inline-block;background:${BRAND_GREEN};color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;">${esc(opts.ctaLabel)}</a>
         </p>`
      : "";

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f4f6f8;padding:24px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:${NAVY};padding:18px 24px;">
        <span style="color:#ffffff;font-size:18px;font-weight:bold;">Trade<span style="color:#4ade80;">Ethiopia</span></span>
      </div>
      <div style="padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 10px;font-size:19px;color:${NAVY};">${esc(opts.heading)}</h2>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">${opts.intro}</p>
        ${opts.body}
        ${cta}
      </div>
      <div style="padding:16px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;">
        <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.5;">
          You received this email because of activity on your TradeEthiopia account.<br/>
          Questions? Reply to this email or call our desk on 9665.
        </p>
      </div>
    </div>
  </div>`;
}

function detailRows(rows: Array<[string, string | null | undefined]>) {
  const visible = rows.filter(([, value]) => value);
  if (visible.length === 0) return "";
  return `<div style="border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;background:#f8fafc;">
    ${visible
      .map(
        ([label, value]) =>
          `<p style="margin:0 0 8px;font-size:13px;color:#334155;"><strong style="color:#0f172a;">${esc(label)}:</strong> ${esc(value)}</p>`
      )
      .join("")}
  </div>`;
}

interface LeadDetails {
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string | null;
  itemRequested: string;
  requestedAmount: string;
  budget?: string | null;
  notes?: string | null;
}

/** Sent to a supplier when a buyer submits an inquiry targeting their company. */
export function sellerNewLeadEmail(opts: LeadDetails & { companyName: string; dashboardPath: string }) {
  return {
    subject: `New buyer inquiry: ${opts.itemRequested}`,
    html: shell({
      heading: "You have a new buyer inquiry",
      intro: `A buyer has requested a quote from <strong>${esc(opts.companyName)}</strong> on TradeEthiopia. Their contact details are below — responding quickly makes a real difference.`,
      body: detailRows([
        ["Buyer", opts.buyerName],
        ["Phone", opts.buyerPhone],
        ["Email", opts.buyerEmail],
        ["Item requested", opts.itemRequested],
        ["Quantity / amount", opts.requestedAmount],
        ["Budget / destination", opts.budget],
        ["Notes", opts.notes],
      ]),
      ctaLabel: "Open Leads Inbox",
      ctaHref: `${baseUrl()}${opts.dashboardPath}`,
    }),
  };
}

/** Confirmation to the buyer that their request was received. */
export function buyerLeadConfirmationEmail(opts: LeadDetails & { targetCompanyName?: string | null }) {
  const who = opts.targetCompanyName
    ? `<strong>${esc(opts.targetCompanyName)}</strong>`
    : "our sourcing desk and matching verified suppliers";

  return {
    subject: `We received your request: ${opts.itemRequested}`,
    html: shell({
      heading: "Your request has been received",
      intro: `Thanks ${esc(opts.buyerName)} — your sourcing request has been sent to ${who}. You'll be contacted on the phone number below, usually within one business day.`,
      body: detailRows([
        ["Item requested", opts.itemRequested],
        ["Quantity / amount", opts.requestedAmount],
        ["Budget / destination", opts.budget],
        ["We'll contact you on", opts.buyerPhone],
      ]),
      ctaLabel: "Track your requests",
      ctaHref: `${baseUrl()}/mydashboard/buyer`,
    }),
  };
}

/** Sent to a supplier when an admin approves or rejects one of their listings. */
export function listingDecisionEmail(opts: {
  productName: string;
  approved: boolean;
  companyName?: string | null;
  dashboardPath: string;
}) {
  if (opts.approved) {
    return {
      subject: `Your listing is live: ${opts.productName}`,
      html: shell({
        heading: "Your listing has been approved",
        intro: `<strong>${esc(opts.productName)}</strong> has passed review and is now visible to buyers on the TradeEthiopia marketplace.`,
        body: detailRows([
          ["Listing", opts.productName],
          ["Status", "Approved and published"],
          ["Company", opts.companyName],
        ]),
        ctaLabel: "View your listings",
        ctaHref: `${baseUrl()}${opts.dashboardPath}`,
      }),
    };
  }

  return {
    subject: `Action needed on your listing: ${opts.productName}`,
    html: shell({
      heading: "Your listing needs changes",
      intro: `<strong>${esc(opts.productName)}</strong> was reviewed and could not be published as submitted. This is usually down to incomplete details, unclear pricing, or image quality.`,
      body: detailRows([
        ["Listing", opts.productName],
        ["Status", "Not approved"],
        ["Company", opts.companyName],
      ]),
      ctaLabel: "Edit and resubmit",
      ctaHref: `${baseUrl()}${opts.dashboardPath}`,
    }),
  };
}
