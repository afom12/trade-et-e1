/**
 * Contact phone validation shared by inquiry and RFQ forms.
 *
 * TradeEthiopia started as an Ethiopian marketplace, so the original rule only
 * accepted Ethiopian mobile numbers. Africa Trade and the international B2B
 * track serve buyers across the continent and beyond, and an Ethiopian-only
 * rule silently rejected every Nigerian, Kenyan or European buyer. The rule is
 * now: an Ethiopian number in any of its usual local forms, OR any number in
 * international E.164 form (a leading "+", country code, 8–15 digits total).
 */

/** Ethiopian mobile number: +2519XXXXXXXX / +2517XXXXXXXX or 09XXXXXXXX / 07XXXXXXXX. */
export const ETHIOPIAN_PHONE_REGEX = /^(\+251|0)[97]\d{8}$/;

/** E.164: "+" then a non-zero country-code digit, 8–15 digits in total. */
export const E164_PHONE_REGEX = /^\+[1-9]\d{7,14}$/;

/** Removes the separators people commonly type: spaces, dashes, dots, parentheses. */
export function compactPhone(raw: string): string {
  return raw.trim().replace(/[\s\-().]/g, "");
}

/** True for an Ethiopian local/international number or any E.164 number. */
export function isValidContactPhone(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  const compact = compactPhone(raw);
  return ETHIOPIAN_PHONE_REGEX.test(compact) || E164_PHONE_REGEX.test(compact);
}

export const CONTACT_PHONE_ERROR =
  "Enter a valid phone number: an Ethiopian number (e.g. 0911223344) or an international number with country code (e.g. +234 803 123 4567).";
