import { z } from "zod";

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters long"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+92|0)?3[0-9]{9}$/, "Please provide a valid Pakistani mobile number (e.g. 03001234567)"),
  addressLine1: z.string().trim().min(5, "Address line 1 must be at least 5 characters long"),
  addressLine2: z.string().trim().optional(),
  city: z.string().trim().min(2, "City is required"),
  province: z.string().trim().min(2, "Province is required"),
  postalCode: z.string().trim().optional(),
  isDefaultShipping: z.boolean().default(false),
  isDefaultBilling: z.boolean().default(false),
});

export type AddressInput = z.infer<typeof addressSchema>;
