import prisma from "@/lib/prisma";

export type ArifpayReceiptData = {
  nonce: string;
  providerReference: string | null;
  amount: string;
  currency: string;
  status: string;
  paidAt: string | null;
  packageNames: string[];
  purpose: string;
  returnPath: string;
  isOwner: boolean;
};

export async function loadArifpayReceipt(
  nonce: string,
  userId: string,
): Promise<ArifpayReceiptData | null> {
  const intent = await prisma.arifpayPaymentIntent.findUnique({
    where: { nonce },
    include: {
      package: { select: { name: true } },
    },
  });

  if (!intent) return null;

  const isOwner = intent.userId === userId;

  let packageNames: string[] = [];
  if (intent.package?.name) {
    packageNames.push(intent.package.name);
  } else if (intent.newPkgPlanIds.length > 0) {
    const plans = await prisma.newPkgPlan.findMany({
      where: { id: { in: intent.newPkgPlanIds } },
      select: { name: true },
    });
    packageNames = plans.map((p) => p.name);
  }

  return {
    nonce: intent.nonce,
    providerReference: intent.providerReference,
    amount: intent.amount.toString(),
    currency: intent.currency,
    status: intent.status,
    paidAt: intent.paidAt ? intent.paidAt.toISOString() : null,
    packageNames,
    purpose: intent.purpose,
    returnPath: intent.returnPath,
    isOwner,
  };
}
