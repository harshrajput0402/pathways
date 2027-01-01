import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

export const REQUEST_TYPES = [
  "Career guidance",
  "Education planning",
  "International study/career pathway",
  "Skills development",
  "Employer/talent matching",
  "Other",
] as const;

export const requestSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120, "Name must be 120 characters or fewer."),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number.")
    .max(32, "Phone number must be 32 characters or fewer.")
    .regex(/^[+()\d\s.-]+$/, "Use digits and common phone-number characters only."),
  requestType: z.enum(REQUEST_TYPES, { error: "Choose a request type from the list." }),
  cityArea: z.string().trim().min(1, "Enter your city or area.").max(160),
  preferredDate: z
    .string()
    .refine((value) => {
      if (!value) return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
    }, "Choose a valid preferred date.")
    .optional()
    .default(""),
  language: z.enum(["English", "Hindi"], { error: "Choose English or Hindi." }),
  educationLevel: optionalText(120),
  targetCountry: optionalText(120),
  careerGoal: optionalText(1000),
  notes: optionalText(2000),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12, "Use at least 12 characters.").max(128),
});

export const createStaffSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(["admin", "employee"]),
});

export const updateRequestSchema = z
  .object({
    status: z.enum(["new", "contacted", "matched", "closed"]).optional(),
    providerId: z.string().uuid().nullable().optional(),
  })
  .refine((value) => value.status !== undefined || value.providerId !== undefined, {
    message: "Choose a status or provider change.",
  });
