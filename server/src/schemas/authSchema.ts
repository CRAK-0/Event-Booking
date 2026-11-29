import { z } from "zod";

export const registerSchema = z.object({
  full_name: z.string().trim().min(1),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});
