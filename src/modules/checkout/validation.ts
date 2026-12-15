import { z } from "zod";

import { addressIdSchema } from "@/modules/addresses/validation";

export const checkoutSubmissionSchema = z.object({
  addressId: addressIdSchema,
  idempotencyKey: z.string().uuid(),
});
