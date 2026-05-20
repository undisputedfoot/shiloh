import { z } from "zod";

export const uuidParamValidator = z.object({
  id: z.string().uuid()
});

export type UuidParams = z.infer<typeof uuidParamValidator>;
