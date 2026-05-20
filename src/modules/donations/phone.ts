import { ApplicationError } from "../../common/errors/application-error";

export function normalizeMpesaPhone(input: string): string {
  const digits = input.replace(/[^\d]/g, "");

  if (/^254(7|1)\d{8}$/.test(digits)) {
    return digits;
  }

  if (/^0(7|1)\d{8}$/.test(digits)) {
    return `254${digits.slice(1)}`;
  }

  if (/^(7|1)\d{8}$/.test(digits)) {
    return `254${digits}`;
  }

  throw new ApplicationError("Phone number must be a valid Kenyan M-Pesa number", "INVALID_MPESA_PHONE", 400, {
    phone: "Use a Kenyan Safaricom format like 0712345678 or 254712345678"
  });
}
