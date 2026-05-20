import type { ErrorFields } from "./application-error";

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    fields?: ErrorFields;
  };
}

export function errorResponse(code: string, message: string, fields?: ErrorFields): ApiErrorResponse {
  return {
    error: {
      code,
      message,
      ...(fields ? { fields } : {})
    }
  };
}
