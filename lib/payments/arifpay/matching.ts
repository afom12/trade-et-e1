import { Prisma } from "@/app/generated/prisma/client";

export class ArifpayPaymentMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArifpayPaymentMismatchError";
  }
}

function parseVerifiedAmount(value: string | number): Prisma.Decimal {
  try {
    return new Prisma.Decimal(value);
  } catch {
    throw new ArifpayPaymentMismatchError("ArifPay returned an invalid payment amount.");
  }
}

export function assertArifpayPaymentMatches(input: {
  expectedNonce: string;
  expectedAmount: Prisma.Decimal | string | number;
  expectedCurrency: string;
  actualNonce: string;
  actualAmount: string | number;
  actualCurrency: string;
}): void {
  if (input.actualNonce !== input.expectedNonce) {
    throw new ArifpayPaymentMismatchError(
      `ArifPay transaction nonce mismatch: expected "${input.expectedNonce}", received "${input.actualNonce}".`,
    );
  }
  if (input.actualCurrency.toUpperCase() !== input.expectedCurrency.toUpperCase()) {
    throw new ArifpayPaymentMismatchError(
      `ArifPay currency mismatch: expected "${input.expectedCurrency}", received "${input.actualCurrency}".`,
    );
  }
  const expectedDec = new Prisma.Decimal(input.expectedAmount);
  const actualDec = parseVerifiedAmount(input.actualAmount);
  if (!actualDec.equals(expectedDec)) {
    throw new ArifpayPaymentMismatchError(
      `ArifPay amount mismatch: expected ${expectedDec.toString()}, received ${actualDec.toString()}.`,
    );
  }
}
