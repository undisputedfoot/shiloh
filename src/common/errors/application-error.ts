export type ErrorFields = Record<string, string | string[]>;

export class ApplicationError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly fields: ErrorFields | undefined;

  public constructor(message: string, code = "APPLICATION_ERROR", statusCode = 500, fields?: ErrorFields) {
    super(message);
    this.name = "ApplicationError";
    this.code = code;
    this.statusCode = statusCode;
    this.fields = fields;
  }
}
