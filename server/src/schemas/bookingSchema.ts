import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.number().int().positive(),
  items: z
    .array(
      z.object({
        ticket_category_id: z.number().int().positive(),
        quantity: z.number().int().positive().max(10),
      }),
    )
    .min(1)
    .refine(
      (items) =>
        new Set(items.map((i) => i.ticket_category_id)).size === items.length,
      { message: "Duplicate ticket categories are not allowed" },
    ),
});
