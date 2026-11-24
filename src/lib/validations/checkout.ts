import { z } from "zod";

// Pakistani phone regex: matches +923001234567, 00923001234567, 03001234567, 923001234567, or 03xx-xxxxxxx
const pakistaniPhoneRegex = /^(?:\+92|0092|92|0)?3[0-9]{2}-?[0-9]{7}$/;

export const pakistaniProvinces = [
  "Sindh",
  "Punjab",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Azad Jammu & Kashmir",
  "Gilgit-Baltistan",
] as const;

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  phone: z
    .string()
    .trim()
    .regex(pakistaniPhoneRegex, "Please enter a valid Pakistani mobile number (e.g., 03001234567)"),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val.includes("@") || pakistaniPhoneRegex.test(val.replace(/[-\s]/g, "")),
      "Please enter a valid email address or Pakistani mobile number"
    ),
  addressLine1: z.string().trim().min(5, "Street address / House number is required"),
  addressLine2: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2, "City is required (e.g., Karachi, Lahore, Islamabad)"),
  province: z.enum(pakistaniProvinces, {
    message: "Please select a valid province or territory",
  }),
  postalCode: z.string().trim().optional().nullable(),
  country: z.literal("Pakistan").default("Pakistan"),
});

export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;

export const checkoutItemSchema = z.object({
  variantId: z.string().min(1, "Variant ID is required"),
  quantity: z.number().int().positive("Quantity must be at least 1"),
});

export const checkoutQuoteSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "Cart must have at least one item"),
  province: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  couponCode: z.string().trim().optional().nullable(),
});

export const checkoutSubmitSchema = z
  .object({
    items: z.array(checkoutItemSchema).min(1, "Order must contain at least one fragrance"),
    shippingAddress: shippingAddressSchema,
    billingAddress: shippingAddressSchema.optional().nullable(),
    paymentMethod: z.enum(["COD", "BANK_TRANSFER", "EASYPAISA", "JAZZCASH"]),
    couponCode: z.string().trim().optional().nullable(),
    customerNotes: z.string().trim().max(500, "Notes cannot exceed 500 characters").optional().nullable(),
    transactionReference: z.string().trim().max(100).optional().nullable(),
    senderAccount: z.string().trim().max(100).optional().nullable(),
    paymentScreenshot: z.string().trim().optional().nullable(),
    idempotencyKey: z.string().trim().min(8, "Idempotency key required"),
  })
  .refine(
    (data) => {
      // Non-COD orders (Bank Transfer, JazzCash, Easypaisa) require either Transaction ID (TRX) or Screenshot Proof
      if (data.paymentMethod !== "COD") {
        const hasTrx = !!data.transactionReference && data.transactionReference.trim().length >= 4;
        const hasScreenshot = !!data.paymentScreenshot && data.paymentScreenshot.trim().length > 0;
        return hasTrx || hasScreenshot;
      }
      return true;
    },
    {
      message:
        "Please provide either your Transaction ID (TRX ID) or upload a payment screenshot / receipt proof to complete your order.",
      path: ["transactionReference"],
    }
  );

export type CheckoutSubmitInput = z.infer<typeof checkoutSubmitSchema>;

export const couponValidateSchema = z.object({
  code: z.string().trim().min(2, "Coupon code is required"),
  subtotal: z.number().positive("Subtotal must be positive"),
});

export const orderTrackingSchema = z.object({
  orderNumber: z.string().trim().min(5, "Order number is required"),
  phoneOrEmail: z.string().trim().min(3, "Phone number or email is required"),
});
