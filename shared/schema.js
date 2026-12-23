import { z } from "zod";
import { categories, limit } from "./items.js";
const count = z.number().int().min(0).max(limit);
const details = z.strictObject({
  name: z.string().trim().min(1).max(60),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9][A-Z0-9-]{0,19}$/,
      "Use 1–20 letters, digits or hyphens, starting with a letter or digit.",
    ),
  category: z.enum(categories),
  minimum: count,
});
const adjustment = z.strictObject({
  delta: z
    .number()
    .int()
    .min(-limit)
    .max(limit)
    .refine((n) => n !== 0, "Enter a nonzero change."),
  note: z.string().trim().max(100),
});
export function opening(item) {
  return {
    ...item,
    history: [
      { delta: item.quantity, note: "Opening balance", at: new Date() },
    ],
  };
}
export { count, details, adjustment };
