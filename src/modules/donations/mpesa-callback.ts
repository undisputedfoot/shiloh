import { z } from "zod";
import { ApplicationError } from "../../common/errors/application-error";

export interface ParsedMpesaCallback {
  merchantRequestId: string;
  checkoutRequestId: string;
  resultCode: number;
  resultDesc: string;
  amount?: number | undefined;
  receiptNumber?: string | undefined;
  phone?: string | undefined;
  transactionDate?: Date | undefined;
}

const callbackItemValidator = z.object({
  Name: z.string(),
  Value: z.unknown().optional()
});

const callbackBodyValidator = z.object({
  Body: z.object({
    stkCallback: z.object({
      MerchantRequestID: z.string().min(1),
      CheckoutRequestID: z.string().min(1),
      ResultCode: z.union([z.number(), z.string()]),
      ResultDesc: z.string(),
      CallbackMetadata: z
        .object({
          Item: z.array(callbackItemValidator).default([])
        })
        .optional()
    })
  })
});

function callbackValue(items: readonly z.infer<typeof callbackItemValidator>[], name: string): unknown {
  return items.find((item) => item.Name === name)?.Value;
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function toStringValue(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
  return undefined;
}

export function parseMpesaTransactionDate(value: unknown): Date | undefined {
  const raw = toStringValue(value);
  if (!raw || !/^\d{14}$/.test(raw)) {
    return undefined;
  }

  const year = Number(raw.slice(0, 4));
  const month = Number(raw.slice(4, 6));
  const day = Number(raw.slice(6, 8));
  const hour = Number(raw.slice(8, 10));
  const minute = Number(raw.slice(10, 12));
  const second = Number(raw.slice(12, 14));

  return new Date(Date.UTC(year, month - 1, day, hour - 3, minute, second));
}

export function parseMpesaCallback(body: unknown): ParsedMpesaCallback {
  const parsed = callbackBodyValidator.safeParse(body);
  if (!parsed.success) {
    throw new ApplicationError("Invalid M-Pesa callback payload", "INVALID_MPESA_CALLBACK", 400);
  }

  const callback = parsed.data.Body.stkCallback;
  const metadata = callback.CallbackMetadata?.Item ?? [];

  return {
    merchantRequestId: callback.MerchantRequestID,
    checkoutRequestId: callback.CheckoutRequestID,
    resultCode: Number(callback.ResultCode),
    resultDesc: callback.ResultDesc,
    amount: toNumber(callbackValue(metadata, "Amount")),
    receiptNumber: toStringValue(callbackValue(metadata, "MpesaReceiptNumber")),
    phone: toStringValue(callbackValue(metadata, "PhoneNumber")),
    transactionDate: parseMpesaTransactionDate(callbackValue(metadata, "TransactionDate"))
  };
}
