import { PublicationStatus } from "@prisma/client";
import { z } from "zod";

export const publicationStatusValidator = z.nativeEnum(PublicationStatus);

export const optionalPublicationStatusQueryValidator = z.object({
  publicationStatus: publicationStatusValidator.optional()
});
