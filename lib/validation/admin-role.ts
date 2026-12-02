import { z } from "zod";

export const createRoleSchema = z.object({
  name: z.string().trim().min(2, "Role name must be at least 2 characters.").max(80, "Role name is too long."),
  code: z
    .string()
    .trim()
    .max(80, "Role code is too long.")
    .optional()
    .or(z.literal("")),
});

export function normalizeRoleCode(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
