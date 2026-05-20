import { z } from "zod";
import { ApplicationError } from "../../common/errors/application-error";
import { env } from "../../config/env";

export interface StkPushInput {
  phone: string;
  amount: number;
  accountReference: string;
  transactionDesc: string;
}

export interface StkPushResponse {
  merchantRequestId: string | null;
  checkoutRequestId: string | null;
  responseCode: string;
  responseDescription: string;
  customerMessage: string | null;
  raw: unknown;
}

export interface StkPushQueryResponse {
  merchantRequestId: string | null;
  checkoutRequestId: string | null;
  responseCode: string;
  responseDescription: string;
  resultCode: number | null;
  resultDesc: string | null;
  raw: unknown;
}

export interface MpesaClient {
  initiateStkPush(input: StkPushInput): Promise<StkPushResponse>;
  queryStkPush(checkoutRequestId: string): Promise<StkPushQueryResponse>;
}

const oauthResponseValidator = z.object({
  access_token: z.string().min(1),
  expires_in: z.union([z.string(), z.number()]).optional()
});

const stkResponseValidator = z
  .object({
    MerchantRequestID: z.string().optional(),
    CheckoutRequestID: z.string().optional(),
    ResponseCode: z.union([z.string(), z.number()]),
    ResponseDescription: z.string().optional(),
    CustomerMessage: z.string().optional()
  })
  .passthrough();

const stkQueryResponseValidator = z
  .object({
    MerchantRequestID: z.string().optional(),
    CheckoutRequestID: z.string().optional(),
    ResponseCode: z.union([z.string(), z.number()]),
    ResponseDescription: z.string().optional(),
    ResultCode: z.union([z.string(), z.number()]).optional(),
    ResultDesc: z.string().optional()
  })
  .passthrough();

function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new ApplicationError(`M-Pesa environment variable ${name} is not configured`, "MPESA_NOT_CONFIGURED", 500);
  }

  return value;
}

function darajaBaseUrl(): string {
  return env.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
}

export function mpesaTimestamp(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes): string => {
    const part = parts.find((item) => item.type === type);
    if (!part) throw new Error(`Missing timestamp part ${type}`);
    return part.value;
  };

  return `${value("year")}${value("month")}${value("day")}${value("hour")}${value("minute")}${value("second")}`;
}

export function buildStkPassword(shortcode: string, passkey: string, timestamp: string): string {
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text.length === 0) {
    return {};
  }

  return JSON.parse(text) as unknown;
}

export class DarajaMpesaClient implements MpesaClient {
  private accessToken: { token: string; expiresAt: number } | undefined;

  public async initiateStkPush(input: StkPushInput): Promise<StkPushResponse> {
    const shortcode = requireEnv("MPESA_SHORTCODE", env.MPESA_SHORTCODE);
    const passkey = requireEnv("MPESA_PASSKEY", env.MPESA_PASSKEY);
    const callbackUrl = requireEnv("MPESA_CALLBACK_URL", env.MPESA_CALLBACK_URL);
    const timestamp = mpesaTimestamp();
    const token = await this.getAccessToken();

    const response = await fetch(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: buildStkPassword(shortcode, passkey, timestamp),
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: input.amount,
        PartyA: input.phone,
        PartyB: shortcode,
        PhoneNumber: input.phone,
        CallBackURL: callbackUrl,
        AccountReference: input.accountReference,
        TransactionDesc: input.transactionDesc
      })
    });

    const json = await parseJsonResponse(response);

    if (!response.ok) {
      throw new ApplicationError("M-Pesa STK Push request failed", "MPESA_PROVIDER_ERROR", 502);
    }

    const parsed = stkResponseValidator.parse(json);
    return {
      merchantRequestId: parsed.MerchantRequestID ?? null,
      checkoutRequestId: parsed.CheckoutRequestID ?? null,
      responseCode: String(parsed.ResponseCode),
      responseDescription: parsed.ResponseDescription ?? "No response description",
      customerMessage: parsed.CustomerMessage ?? null,
      raw: json
    };
  }

  public async queryStkPush(checkoutRequestId: string): Promise<StkPushQueryResponse> {
    const shortcode = requireEnv("MPESA_SHORTCODE", env.MPESA_SHORTCODE);
    const passkey = requireEnv("MPESA_PASSKEY", env.MPESA_PASSKEY);
    const timestamp = mpesaTimestamp();
    const token = await this.getAccessToken();

    const response = await fetch(`${darajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: buildStkPassword(shortcode, passkey, timestamp),
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      })
    });

    const json = await parseJsonResponse(response);

    if (!response.ok) {
      throw new ApplicationError("M-Pesa STK query request failed", "MPESA_PROVIDER_ERROR", 502);
    }

    const parsed = stkQueryResponseValidator.parse(json);
    return {
      merchantRequestId: parsed.MerchantRequestID ?? null,
      checkoutRequestId: parsed.CheckoutRequestID ?? null,
      responseCode: String(parsed.ResponseCode),
      responseDescription: parsed.ResponseDescription ?? "No response description",
      resultCode: parsed.ResultCode === undefined ? null : Number(parsed.ResultCode),
      resultDesc: parsed.ResultDesc ?? null,
      raw: json
    };
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.accessToken && this.accessToken.expiresAt > now + 30_000) {
      return this.accessToken.token;
    }

    const consumerKey = requireEnv("MPESA_CONSUMER_KEY", env.MPESA_CONSUMER_KEY);
    const consumerSecret = requireEnv("MPESA_CONSUMER_SECRET", env.MPESA_CONSUMER_SECRET);
    const basicToken = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
    const response = await fetch(`${darajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
      method: "GET",
      headers: {
        Authorization: `Basic ${basicToken}`
      }
    });
    const json = await parseJsonResponse(response);

    if (!response.ok) {
      throw new ApplicationError("M-Pesa authentication failed", "MPESA_AUTH_FAILED", 502);
    }

    const parsed = oauthResponseValidator.parse(json);
    const expiresSeconds = parsed.expires_in ? Number(parsed.expires_in) : 3600;
    this.accessToken = {
      token: parsed.access_token,
      expiresAt: now + expiresSeconds * 1000
    };

    return parsed.access_token;
  }
}
