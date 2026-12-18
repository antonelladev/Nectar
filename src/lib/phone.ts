/**
 * Bolivian mobile numbers: 8 digits starting with 6 or 7 (Entel, Tigo, Viva), country code +591.
 * Accepts what people actually type ("71234567", "7123 4567", "+591 71234567", "59171234567")
 * and returns the canonical "+59171234567", or null if it is not a valid mobile number.
 */
export function normalizeBoMobile(input: string): string | null {
  let digits = input.replace(/[\s()\-.]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 11 && digits.startsWith("591")) digits = digits.slice(3);
  return /^[67]\d{7}$/.test(digits) ? `+591${digits}` : null;
}

export const BO_MOBILE_HINT = "Enter a Bolivian mobile number: 8 digits starting with 6 or 7.";
export const BO_MOBILE_HINT_ES = "Escribe un celular boliviano: 8 dígitos que empiecen con 6 o 7.";
export const boMobileHint = (lang: "es" | "en") => (lang === "es" ? BO_MOBILE_HINT_ES : BO_MOBILE_HINT);
