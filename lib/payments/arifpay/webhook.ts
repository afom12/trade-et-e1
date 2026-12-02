import { createHash } from "node:crypto";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { checkArifpayWebhookSignature } from "./client";
import { arifpayWebhookPayloadSchema, type ArifpayWebhookPayload } from "./schemas";
import { reconcileArifpayPackagePayment, recordArifpayWebhookEvent } from "./package-payments";

export type ArifpayWebhookResult = {
  status: number;
  body: string | null;
};

const ok = (body: string | null = null): ArifpayWebhookResult => ({ status: 200, body });
const bad = (status: number, message: string): ArifpayWebhookResult => ({
  status,
  body: JSON.stringify({ error: message }),
});

export async function processArifpayWebhook(
  rawBody: string,
  headers: Pick<Headers, "get">,
): Promise<ArifpayWebhookResult> {
  if (!checkArifpayWebhookSignature(rawBody, headers)) {
    return bad(401, "Invalid ArifPay webhook signature.");
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return bad(400, "Invalid JSON payload.");
  }

  const parsed = arifpayWebhookPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return bad(400, "Invalid ArifPay webhook format.");
  }

  const payload: ArifpayWebhookPayload = parsed.data;
  const nonce = payload.nonce || (payload.data?.nonce as string | undefined);
  const sessionId =
    payload.sessionId ||
    payload.session_id ||
    (payload.data?.sessionId as string | undefined) ||
    (payload.data?.session_id as string | undefined);

  // Look up intent by nonce or sessionId
  const intent = await prisma.arifpayPaymentIntent.findFirst({
    where: {
      OR: [
        ...(nonce ? [{ nonce }] : []),
        ...(sessionId ? [{ sessionId }] : []),
      ],
    },
  });

  if (!intent) {
    // If not our transaction, acknowledge to stop gateway retries
    return ok(JSON.stringify({ received: true, note: "Unrecognized intent" }));
  }

  const eventKey = createHash("sha256").update(rawBody).digest("hex");
  const eventType = payload.transactionStatus || payload.transaction?.transactionStatus || payload.paymentStatus || payload.status || "STATUS_UPDATE";

  await recordArifpayWebhookEvent({
    paymentIntentId: intent.id,
    eventKey,
    eventType,
    outcome: "RECEIVED",
    payload: payload as unknown as Prisma.InputJsonValue,
  });

  try {
    const updated = await reconcileArifpayPackagePayment(intent.nonce);
    return ok(JSON.stringify({ received: true, status: updated.status }));
  } catch (err) {
    console.error("[arifpay] Webhook reconciliation error:", err);
    return bad(500, "ArifPay webhook processing failed.");
  }
}
