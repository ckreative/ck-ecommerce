import { z } from 'zod';

/**
 * Shop type enum matching database constraints
 */
export const shopTypeEnum = z.enum(['shop', 'mini-shop']);

/**
 * Create shop validation schema
 */
export const createShopSchema = z.object({
  name: z
    .string()
    .min(1, 'Shop name is required')
    .max(255, 'Shop name is too long'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(255, 'Slug is too long')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  type: shopTypeEnum,
  description: z
    .string()
    .max(500, 'Description is too long')
    .optional()
    .nullable(),
  currency: z
    .string()
    .length(3, 'Currency code must be 3 characters')
    .regex(/^[A-Z]{3}$/, 'Currency code must be 3 uppercase letters')
    .default('USD'),
  timezone: z
    .string()
    .min(1, 'Timezone is required')
    .default('UTC'),
  domain: z
    .string()
    .regex(/^([a-z0-9-]+\.)*[a-z0-9-]+\.[a-z]{2,}$/, 'Please enter a valid domain')
    .optional()
    .nullable()
    .or(z.literal('')),
  logo: z
    .string()
    .url('Please enter a valid URL for the logo')
    .optional()
    .nullable()
    .or(z.literal('')),
  is_active: z
    .boolean()
    .optional()
    .default(true),
});

/**
 * Update shop validation schema
 */
export const updateShopSchema = createShopSchema.extend({
  organization_id: z
    .string()
    .uuid('Invalid organization ID')
    .optional(),
});

/**
 * Shop settings validation schema
 */
export const shopSettingsSchema = z.object({
  name: z
    .string()
    .min(1, 'Shop name is required')
    .max(255, 'Shop name is too long'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(255, 'Slug is too long')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  type: shopTypeEnum,
  description: z
    .string()
    .max(500, 'Description is too long')
    .optional()
    .nullable(),
  currency: z
    .string()
    .length(3, 'Currency code must be 3 characters')
    .regex(/^[A-Z]{3}$/, 'Currency code must be 3 uppercase letters'),
  timezone: z
    .string()
    .min(1, 'Timezone is required'),
  domain: z
    .string()
    .regex(/^([a-z0-9-]+\.)*[a-z0-9-]+\.[a-z]{2,}$/, 'Please enter a valid domain')
    .optional()
    .nullable()
    .or(z.literal('')),
  logo: z
    .string()
    .url('Please enter a valid URL for the logo')
    .optional()
    .nullable()
    .or(z.literal('')),
  is_active: z
    .boolean()
    .optional()
    .default(true),
  
  // Shop-specific settings
  allow_guest_checkout: z
    .boolean()
    .optional()
    .default(true),
  enable_reviews: z
    .boolean()
    .optional()
    .default(true),
  enable_wishlist: z
    .boolean()
    .optional()
    .default(true),
  min_order_amount: z
    .number()
    .min(0, 'Minimum order amount cannot be negative')
    .optional()
    .nullable(),
  max_order_amount: z
    .number()
    .min(0, 'Maximum order amount cannot be negative')
    .optional()
    .nullable(),
  tax_rate: z
    .number()
    .min(0, 'Tax rate cannot be negative')
    .max(100, 'Tax rate cannot exceed 100%')
    .optional()
    .nullable(),
  shipping_enabled: z
    .boolean()
    .optional()
    .default(true),
  pickup_enabled: z
    .boolean()
    .optional()
    .default(false),
});

/**
 * Shop product validation schema
 */
export const shopProductSchema = z.object({
  name: z
    .string()
    .min(1, 'Product name is required')
    .max(255, 'Product name is too long'),
  sku: z
    .string()
    .min(1, 'SKU is required')
    .max(100, 'SKU is too long'),
  description: z
    .string()
    .max(5000, 'Description is too long')
    .optional()
    .nullable(),
  price: z
    .number()
    .min(0, 'Price cannot be negative')
    .max(999999.99, 'Price is too high'),
  compare_price: z
    .number()
    .min(0, 'Compare price cannot be negative')
    .max(999999.99, 'Compare price is too high')
    .optional()
    .nullable(),
  cost: z
    .number()
    .min(0, 'Cost cannot be negative')
    .max(999999.99, 'Cost is too high')
    .optional()
    .nullable(),
  quantity: z
    .number()
    .int('Quantity must be a whole number')
    .min(0, 'Quantity cannot be negative'),
  track_quantity: z
    .boolean()
    .optional()
    .default(true),
  weight: z
    .number()
    .min(0, 'Weight cannot be negative')
    .optional()
    .nullable(),
  is_active: z
    .boolean()
    .optional()
    .default(true),
});

// Type exports
export type ShopType = z.infer<typeof shopTypeEnum>;
export type CreateShopData = z.infer<typeof createShopSchema>;
export type UpdateShopData = z.infer<typeof updateShopSchema>;
export type ShopSettingsData = z.infer<typeof shopSettingsSchema>;
export type ShopProductData = z.infer<typeof shopProductSchema>;