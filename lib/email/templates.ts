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
export function escapeEmailHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Removes header-breaking control characters from dynamic subject text. */
export function safeEmailSubject(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function shell(opts: { heading: string; intro: string; body: string; ctaLabel?: string; ctaHref?: string }) {
  const cta =
    opts.ctaLabel && opts.ctaHref
      ? `<p style="margin:28px 0 8px;">
           <a href="${opts.ctaHref}" style="display:inline-block;background:${BRAND_GREEN};color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;">${escapeEmailHtml(opts.ctaLabel)}</a>
         </p>`
      : "";

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f4f6f8;padding:24px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:${NAVY};padding:18px 24px;">
        <span style="color:#ffffff;font-size:18px;font-weight:bold;">Trade<span style="color:#4ade80;">Ethiopia</span></span>
      </div>
      <div style="padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 10px;font-size:19px;color:${NAVY};">${escapeEmailHtml(opts.heading)}</h2>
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
          `<p style="margin:0 0 8px;font-size:13px;color:#334155;"><strong style="color:#0f172a;">${escapeEmailHtml(label)}:</strong> ${escapeEmailHtml(value)}</p>`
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
      intro: `A buyer has requested a quote from <strong>${escapeEmailHtml(opts.companyName)}</strong> on TradeEthiopia. Their contact details are below — responding quickly makes a real difference.`,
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
    ? `<strong>${escapeEmailHtml(opts.targetCompanyName)}</strong>`
    : "our sourcing desk and matching verified suppliers";

  return {
    subject: `We received your request: ${opts.itemRequested}`,
    html: shell({
      heading: "Your request has been received",
      intro: `Thanks ${escapeEmailHtml(opts.buyerName)} — your sourcing request has been sent to ${who}. You'll be contacted on the phone number below, usually within one business day.`,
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
        intro: `<strong>${escapeEmailHtml(opts.productName)}</strong> has passed review and is now visible to buyers on the TradeEthiopia marketplace.`,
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
      intro: `<strong>${escapeEmailHtml(opts.productName)}</strong> was reviewed and could not be published as submitted. This is usually down to incomplete details, unclear pricing, or image quality.`,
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

/** Sent to a company when an admin reviews one of their verification documents. */
export function documentDecisionEmail(opts: {
  companyName: string;
  documentLabel: string;
  result: "PASS" | "FAIL" | "WARNING";
  details?: string | null;
  dashboardPath: string;
}) {
  const passed = opts.result === "PASS";
  const failed = opts.result === "FAIL";

  const heading = passed
    ? "Document accepted"
    : failed
      ? "Document needs to be replaced"
      : "Document needs another look";

  const intro = passed
    ? `Your <strong>${escapeEmailHtml(opts.documentLabel)}</strong> has been reviewed and accepted.`
    : failed
      ? `Your <strong>${escapeEmailHtml(opts.documentLabel)}</strong> could not be accepted as submitted. Please upload a corrected copy to continue verification.`
      : `Your <strong>${escapeEmailHtml(opts.documentLabel)}</strong> has been reviewed and flagged for follow-up. Our team may contact you for clarification.`;

  return {
    subject: passed
      ? `Document accepted: ${opts.documentLabel}`
      : `Action needed on your ${opts.documentLabel}`,
    html: shell({
      heading,
      intro,
      body: detailRows([
        ["Company", opts.companyName],
        ["Document", opts.documentLabel],
        ["Outcome", passed ? "Accepted" : failed ? "Not accepted" : "Flagged for review"],
        ["Reviewer notes", opts.details],
      ]),
      ctaLabel: passed ? "View your documents" : "Upload a replacement",
      ctaHref: `${baseUrl()}${opts.dashboardPath}`,
    }),
  };
}

/** Sent to a company when its overall verification status changes. */
export function companyVerificationDecisionEmail(opts: {
  companyName: string;
  status: "APPROVED" | "REJECTED" | "ESCALATED" | "IN_REVIEW" | "NOT_SUBMITTED";
  reason?: string | null;
  dashboardPath: string;
}) {
  if (opts.status === "APPROVED") {
    return {
      subject: `${opts.companyName} is now verified on TradeEthiopia`,
      html: shell({
        heading: "Your company is verified",
        intro: `Congratulations — <strong>${escapeEmailHtml(opts.companyName)}</strong> has passed verification. Your verified badge is now visible to buyers, which significantly improves how your listings are trusted and ranked.`,
        body: detailRows([
          ["Company", opts.companyName],
          ["Status", "Verified"],
        ]),
        ctaLabel: "Go to your dashboard",
        ctaHref: `${baseUrl()}${opts.dashboardPath}`,
      }),
    };
  }

  if (opts.status === "REJECTED") {
    return {
      subject: `Verification unsuccessful for ${opts.companyName}`,
      html: shell({
        heading: "Verification was not approved",
        intro: `We reviewed <strong>${escapeEmailHtml(opts.companyName)}</strong> and could not complete verification with the documents provided. You can upload corrected documents and we'll review again — there's no penalty for resubmitting.`,
        body: detailRows([
          ["Company", opts.companyName],
          ["Status", "Not approved"],
          ["Reason", opts.reason],
        ]),
        ctaLabel: "Update your documents",
        ctaHref: `${baseUrl()}${opts.dashboardPath}`,
      }),
    };
  }

  if (opts.status === "ESCALATED") {
    return {
      subject: `Your verification needs additional review`,
      html: shell({
        heading: "Additional review in progress",
        intro: `<strong>${escapeEmailHtml(opts.companyName)}</strong> has been passed to our senior review team for a closer look. No action is needed from you right now — we'll be in touch if we need anything further.`,
        body: detailRows([
          ["Company", opts.companyName],
          ["Status", "Escalated for review"],
          ["Notes", opts.reason],
        ]),
        ctaLabel: "Check your status",
        ctaHref: `${baseUrl()}${opts.dashboardPath}`,
      }),
    };
  }

  return {
    subject: `Verification status updated for ${opts.companyName}`,
    html: shell({
      heading: "Your verification status changed",
      intro: `The verification status for <strong>${escapeEmailHtml(opts.companyName)}</strong> is now <strong>${escapeEmailHtml(opts.status.replaceAll("_", " ").toLowerCase())}</strong>.`,
      body: detailRows([
        ["Company", opts.companyName],
        ["Status", opts.status.replaceAll("_", " ")],
        ["Notes", opts.reason],
      ]),
      ctaLabel: "Check your status",
      ctaHref: `${baseUrl()}${opts.dashboardPath}`,
    }),
  };
}

/**
 * Sent when someone posts a message into a lead's conversation thread.
 *
 * `audience` is who receives it: a buyer hearing back from a supplier, or a
 * supplier hearing back from a buyer.
 */
export function leadReplyEmail(opts: {
  audience: "BUYER" | "SELLER";
  senderName: string;
  itemRequested: string;
  message: string;
}) {
  const toBuyer = opts.audience === "BUYER";

  // Preserve the author's line breaks without allowing any markup through.
  const quoted = escapeEmailHtml(opts.message).replace(/\n/g, "<br/>");

  return {
    subject: toBuyer
      ? `${opts.senderName} replied to your request: ${opts.itemRequested}`
      : `New message about: ${opts.itemRequested}`,
    html: shell({
      heading: toBuyer ? "You have a reply" : "A buyer has replied",
      intro: toBuyer
        ? `<strong>${escapeEmailHtml(opts.senderName)}</strong> responded to your request for <strong>${escapeEmailHtml(opts.itemRequested)}</strong>.`
        : `<strong>${escapeEmailHtml(opts.senderName)}</strong> sent a message about <strong>${escapeEmailHtml(opts.itemRequested)}</strong>.`,
      body: `<div style="border-left:3px solid ${BRAND_GREEN};padding:10px 14px;background:#f8fafc;border-radius:0 8px 8px 0;">
        <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">${quoted}</p>
      </div>`,
      ctaLabel: "Open the conversation",
      ctaHref: toBuyer
        ? `${baseUrl()}/mydashboard/buyer`
        : `${baseUrl()}/mydashboard`,
    }),
  };
}

/**
 * Sent to subscribers when their package membership is expiring within 30 days.
 */
export function packageExpirationReminderEmail(opts: {
  userName: string;
  packageName: string;
  daysRemaining: number;
  expirationDate: string;
}) {
  return {
    subject: `⚠️ Reminder: Your ${opts.packageName} expires in ${opts.daysRemaining} days`,
    html: shell({
      heading: "Package Renewal Reminder",
      intro: `Hello <strong>${escapeEmailHtml(opts.userName)}</strong>, your subscription for <strong>${escapeEmailHtml(opts.packageName)}</strong> is expiring soon.`,
      body:
        detailRows([
          ["Membership Package", opts.packageName],
          ["Expiration Date", opts.expirationDate],
          ["Time Remaining", `${opts.daysRemaining} days`],
          ["Status", "EXPIRING SOON"],
        ]) +
        `<p style="margin:16px 0 0;font-size:13px;color:#64748b;">Renewing your package ensures uninterrupted access to verified supplier profiles, buyer lead access, direct mobile contacts, and marketplace privileges.</p>`,
      ctaLabel: "Renew Package Now",
      ctaHref: `${baseUrl()}/packages`,
    }),
  };
}

/**
 * Sent to a subscriber when their package subscription request is approved by an admin.
 */
export function packageApprovalEmail(opts: {
  userName: string;
  packageName: string;
  durationDays: number;
  paymentReference?: string | null;
}) {
  return {
    subject: `🎉 Your ${opts.packageName} Subscription is Approved & Active!`,
    html: shell({
      heading: "Package Membership Approved",
      intro: `Great news <strong>${escapeEmailHtml(opts.userName)}</strong>! Your subscription request for <strong>${escapeEmailHtml(opts.packageName)}</strong> has been approved and activated by TradeEthiopia.`,
      body:
        detailRows([
          ["Membership Package", opts.packageName],
          ["Duration", `${opts.durationDays} days`],
          ["Payment Reference", opts.paymentReference || "Confirmed"],
          ["Status", "ACTIVE"],
        ]) +
        `<p style="margin:16px 0 0;font-size:13px;color:#64748b;">All membership privileges, supplier profiles, factory certificates, direct contacts, and buyer leads are now fully unlocked for your account.</p>`,
      ctaLabel: "Access Dashboard",
      ctaHref: `${baseUrl()}/mydashboard`,
    }),
  };
}

/**
 * Sent when an admin revokes an active package. The record is retained, but
 * paid features stop immediately.
 */
export function packageAccessRemovedEmail(opts: {
  userName: string;
  packageName: string;
}) {
  return {
    subject: `Your ${safeEmailSubject(opts.packageName)} subscription is inactive`,
    html: shell({
      heading: "Subscription Access Removed",
      intro: `Hello <strong>${escapeEmailHtml(opts.userName)}</strong>, your subscription for <strong>${escapeEmailHtml(opts.packageName)}</strong> is now inactive.`,
      body:
        detailRows([
          ["Membership Package", opts.packageName],
          ["Status", "INACTIVE"],
          ["Access", "Removed"],
        ]) +
        `<p style="margin:16px 0 0;font-size:13px;color:#64748b;">Package features are no longer available. Your payment and subscription history remain on your account. If you believe this was a mistake, please contact TradeEthiopia support.</p>`,
      ctaLabel: "View Subscription Status",
      ctaHref: `${baseUrl()}/mydashboard`,
    }),
  };
}

// ── Consultancy Intake ──────────────────────────────────────────────

/**
 * Internal admin notification when a consultancy application is submitted.
 */
export function consultancyAdminNotificationEmail(opts: {
  applicationId: string;
  fullName: string;
  companyOrg?: string;
  phone: string;
  email: string;
  countryCity: string;
  applicantType: string;
  sector?: string;
  serviceInterested: string;
  needDescription: string;
  businessDetails: string;
  investmentSize?: string;
  timeline?: string;
  preferredMode?: string;
  submittedAt: string;
  attachmentName?: string;
  documentUrl?: string;
  disclaimerAccepted: boolean;
}) {
  return {
    subject: safeEmailSubject(
      `NEW CONSULTANCY APPLICATION — ${opts.serviceInterested} — ${opts.companyOrg || opts.fullName}`
    ),
    html: shell({
      heading: "New Consultancy Application Received",
      intro: `A new consultation request has been submitted through the website.`,
      body: detailRows([
        ["Application Reference", opts.applicationId],
        ["Full Name", opts.fullName],
        ["Company / Organization", opts.companyOrg || "—"],
        ["Phone / WhatsApp", opts.phone],
        ["Email", opts.email],
        ["Country / City", opts.countryCity],
        ["Business Sector / Industry", opts.sector || "—"],
        ["Applicant Type", opts.applicantType],
        ["Service Interested", opts.serviceInterested],
        ["Need Description", opts.needDescription],
        ["Investment / Project Size", opts.investmentSize || "—"],
        ["Timeline", opts.timeline || "—"],
        ["Preferred Mode", opts.preferredMode || "—"],
        [
          "Attached File / Image",
          opts.attachmentName
            ? `📎 ${escapeEmailHtml(opts.attachmentName)} (attached to this email)`
            : "None provided",
        ],
        ["Supporting Document URL", opts.documentUrl || "None provided"],
        ["Disclaimer Accepted", opts.disclaimerAccepted ? "Yes" : "No"],
        ["Submitted At", opts.submittedAt],
      ]) +
        `<p style="margin:16px 0 0;font-size:13px;font-weight:bold;color:${NAVY};">Business Details / Inquiry Message:</p>` +
        `<p style="margin:4px 0 0;font-size:13px;color:#475569;white-space:pre-wrap;">${escapeEmailHtml(opts.businessDetails)}</p>`,
      ctaLabel: "View in Admin Dashboard",
      ctaHref: `${baseUrl()}/admin`,
    }),
  };
}

/**
 * Auto-reply to the applicant confirming receipt of their consultancy request.
 */
export function consultancyApplicantConfirmationEmail(opts: {
  fullName: string;
  serviceInterested: string;
}) {
  return {
    subject: safeEmailSubject(
      `Thank you for contacting TradeEthiopia Consultancy — ${opts.serviceInterested}`
    ),
    html: shell({
      heading: "We've Received Your Consultation Request",
      intro: `Hello <strong>${escapeEmailHtml(opts.fullName)}</strong>,`,
      body:
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">Thank you for contacting TradeEthiopia Consultancy. We have received your consultation request for <strong>${escapeEmailHtml(opts.serviceInterested)}</strong>.</p>` +
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">Our team will review the information provided and contact you regarding the appropriate next step.</p>` +
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">If you have any immediate questions, please contact us:</p>` +
        detailRows([
          ["Phone", "+251 929 243 367 / +251 904 944 444"],
          ["Email", "consultancy@tradethiopia.com"],
          ["Website", "tradethiopia.com"],
        ]) +
        `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;font-style:italic;">Get Expert Advice Before You Invest, Import, Export or Expand.</p>`,
      ctaLabel: "Visit TradeEthiopia",
      ctaHref: baseUrl(),
    }),
  };
}

/**
 * Confirmation sent to the subscriber when they subscribe to the newsletter.
 */
export function newsletterSubscriptionConfirmationEmail(opts: { email: string }) {
  return {
    subject: safeEmailSubject("Subscribed: Welcome to TradeEthiopia Market Intelligence"),
    html: shell({
      heading: "You're Subscribed!",
      intro: `Hello,`,
      body:
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">Thank you for subscribing to <strong>TradeEthiopia Market Intelligence &amp; Factory Deals</strong>.</p>` +
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">You will now receive weekly B2B export prices, commodity digests, tariff updates, and verified supplier drops directly in your inbox.</p>` +
        detailRows([
          ["Subscriber Email", opts.email],
          ["Status", "Subscribed"],
          ["Frequency", "Weekly Digest"],
        ]) +
        `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;font-style:italic;">Stay ahead with Ethiopia's premier digital trade and market insights.</p>`,
      ctaLabel: "Explore Marketplaces",
      ctaHref: baseUrl(),
    }),
  };
}


// ── Aviation & Aircraft Hub ─────────────────────────────────────────

const AVIATION_REQUEST_LABELS: Record<string, string> = {
  requirement: "Find / Need (aircraft requirement)",
  listing: "List offer (aircraft or service listing)",
  enquiry: "Ask question (listing enquiry)",
};

/**
 * Internal admin notification for a new /aviation/enquiry submission.
 * Document links point at stored files; nothing is attached to the email.
 */
export function aviationAdminNotificationEmail(opts: {
  submissionId: string;
  requestType: string;
  nameCompany: string;
  country: string;
  email: string;
  phone: string;
  aircraftOrService: string;
  dealType: string;
  budgetRange?: string;
  requiredDate?: string;
  message?: string;
  listingTitle?: string;
  listingId?: string;
  documents: Array<{ name: string; url: string }>;
  submittedAt: string;
}) {
  const documentList = opts.documents.length
    ? `<p style="margin:16px 0 4px;font-size:13px;font-weight:bold;color:${NAVY};">Uploaded documents (${opts.documents.length}):</p>` +
      `<ul style="margin:0;padding-left:18px;font-size:13px;color:#475569;">${opts.documents
        .map(
          (document) =>
            `<li style="margin:0 0 4px;"><a href="${escapeEmailHtml(document.url)}" style="color:#1565C0;">${escapeEmailHtml(document.name)}</a></li>`
        )
        .join("")}</ul>`
    : "";
  const message = opts.message
    ? `<p style="margin:16px 0 0;font-size:13px;font-weight:bold;color:${NAVY};">Message:</p>` +
      `<p style="margin:4px 0 0;font-size:13px;color:#475569;white-space:pre-wrap;">${escapeEmailHtml(opts.message)}</p>`
    : "";

  return {
    subject: safeEmailSubject(
      `NEW AVIATION SUBMISSION — ${AVIATION_REQUEST_LABELS[opts.requestType] ?? opts.requestType} — ${opts.nameCompany}`
    ),
    html: shell({
      heading: "New Aviation Submission — Pending Review",
      intro: "A new Aviation &amp; Aircraft submission is waiting for admin review. Nothing is published until an administrator approves it.",
      body:
        detailRows([
          ["Reference", opts.submissionId],
          ["Request Type", AVIATION_REQUEST_LABELS[opts.requestType] ?? opts.requestType],
          ["Listing", opts.listingTitle ? `${opts.listingTitle} (${opts.listingId})` : opts.listingId],
          ["Name & Company", opts.nameCompany],
          ["Country", opts.country],
          ["Email", opts.email],
          ["Telephone", opts.phone],
          ["Aircraft / Service Required", opts.aircraftOrService],
          ["Deal Type", opts.dealType],
          ["Budget Range", opts.budgetRange],
          ["Required Date", opts.requiredDate],
          ["Submitted At", opts.submittedAt],
        ]) +
        documentList +
        message,
      ctaLabel: "Review in Admin Dashboard",
      ctaHref: `${baseUrl()}/dashboard/aviation`,
    }),
  };
}

/** Courtesy receipt to the person who submitted the aviation form. */
export function aviationSubmitterConfirmationEmail(opts: {
  nameCompany: string;
  aircraftOrService: string;
  submissionId: string;
}) {
  return {
    subject: safeEmailSubject("TradeEthiopia Aviation — your submission is pending review"),
    html: shell({
      heading: "Your Submission Is Pending Review",
      intro: `Hello <strong>${escapeEmailHtml(opts.nameCompany)}</strong>,`,
      body:
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">Thank you. Your submission is pending review. A TradeEthiopia administrator will check it and contact you. Nothing is published until approved.</p>` +
        detailRows([
          ["Reference", opts.submissionId],
          ["Aircraft / Service", opts.aircraftOrService],
        ]) +
        `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;line-height:1.5;">TradeEthiopia provides aviation introductions and marketplace services. All companies, aircraft, documents and transaction terms remain subject to independent verification. No online payment is taken for aviation introductions.</p>`,
      ctaLabel: "Visit the Aviation Hub",
      ctaHref: `${baseUrl()}/aviation`,
    }),
  };
}
