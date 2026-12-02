import { Prisma } from "@/app/generated/prisma/client";

export class ChapaPaymentMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChapaPaymentMismatchError";
  }
}

function verifiedAmount(value: string | number) {
  try {
    return new Prisma.Decimal(value);
  } catch {
    throw new ChapaPaymentMismatchError("Chapa returned an invalid payment amount.");
  }
}

export function assertChapaPaymentMatches(input: {
  expectedReference: string;
  expectedAmount: Prisma.Decimal | string | number;
  expectedCurrency: string;
  actualReference: string;
  actualAmount: string | number;
  actualCurrency: string;
}) {
  if (input.actualReference !== input.expectedReference) {
    throw new ChapaPaymentMismatchError("Chapa transaction reference does not match.");
  }
  if (input.actualCurrency.toUpperCase() !== input.expectedCurrency.toUpperCase()) {
    throw new ChapaPaymentMismatchError("Chapa payment currency does not match.");
  }
  if (!verifiedAmount(input.actualAmount).equals(new Prisma.Decimal(input.expectedAmount))) {
    throw new ChapaPaymentMismatchError("Chapa payment amount does not match.");
  }
}
