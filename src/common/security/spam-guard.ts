import { ApplicationError } from "../errors/application-error";

const urlPattern = /(https?:\/\/|www\.)/gi;
const suspiciousHtmlPattern = /<\s*script|<\s*iframe|javascript:|on[a-z]+\s*=/i;

export interface SpamCheckInput {
  honeypot?: string | null | undefined;
  textFields: readonly string[];
}

export function assertHumanSubmission(input: SpamCheckInput): void {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new ApplicationError("Submission was rejected", "SPAM_DETECTED", 400);
  }

  const joinedText = input.textFields.join(" ");

  if (suspiciousHtmlPattern.test(joinedText)) {
    throw new ApplicationError("Submission contains unsupported markup", "VALIDATION_ERROR", 400, {
      content: "HTML and script-like content are not allowed"
    });
  }

  const urlCount = joinedText.match(urlPattern)?.length ?? 0;

  if (urlCount > 3) {
    throw new ApplicationError("Submission was rejected", "SPAM_DETECTED", 400);
  }
}
