import { z } from 'zod';

/**
 * Create organization validation schema
 */
export const createOrganizationSchema = z.object({
  name: z
    .string()
    .min(1, 'Organization name is required')
    .max(255, 'Organization name is too long'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(255, 'Slug is too long')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  description: z
    .string()
    .max(500, 'Description is too long')
    .optional()
    .nullable(),
  website: z
    .string()
    .url('Please enter a valid URL')
    .optional()
    .nullable()
    .or(z.literal('')),
  email: z
    .string()
    .min(1, 'Contact email is required')
    .email('Please enter a valid email address'),
  phone: z
    .string()
    .regex(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
  address: z
    .string()
    .max(255, 'Address is too long')
    .optional()
    .nullable(),
  city: z
    .string()
    .max(100, 'City name is too long')
    .optional()
    .nullable(),
  state: z
    .string()
    .max(100, 'State/Province name is too long')
    .optional()
    .nullable(),
  country: z
    .string()
    .max(100, 'Country name is too long')
    .optional()
    .nullable(),
  postal_code: z
    .string()
    .max(20, 'Postal code is too long')
    .optional()
    .nullable(),
  timezone: z
    .string()
    .min(1, 'Timezone is required')
    .default('UTC'),
  currency: z
    .string()
    .length(3, 'Currency code must be 3 characters')
    .regex(/^[A-Z]{3}$/, 'Currency code must be 3 uppercase letters')
    .default('USD'),
});

/**
 * Update organization validation schema
 */
export const updateOrganizationSchema = createOrganizationSchema.extend({
  is_active: z
    .boolean()
    .optional()
    .default(true),
});

/**
 * Organization settings validation schema
 */
export const organizationSettingsSchema = z.object({
  name: z
    .string()
    .min(1, 'Organization name is required')
    .max(255, 'Organization name is too long'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(255, 'Slug is too long')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  description: z
    .string()
    .max(500, 'Description is too long')
    .optional()
    .nullable(),
  website: z
    .string()
    .url('Please enter a valid URL')
    .optional()
    .nullable()
    .or(z.literal('')),
  email: z
    .string()
    .min(1, 'Contact email is required')
    .email('Please enter a valid email address'),
  phone: z
    .string()
    .regex(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
  address: z
    .string()
    .max(255, 'Address is too long')
    .optional()
    .nullable(),
  city: z
    .string()
    .max(100, 'City name is too long')
    .optional()
    .nullable(),
  state: z
    .string()
    .max(100, 'State/Province name is too long')
    .optional()
    .nullable(),
  country: z
    .string()
    .max(100, 'Country name is too long')
    .optional()
    .nullable(),
  postal_code: z
    .string()
    .max(20, 'Postal code is too long')
    .optional()
    .nullable(),
  timezone: z
    .string()
    .min(1, 'Timezone is required'),
  currency: z
    .string()
    .length(3, 'Currency code must be 3 characters')
    .regex(/^[A-Z]{3}$/, 'Currency code must be 3 uppercase letters'),
  tax_id: z
    .string()
    .max(50, 'Tax ID is too long')
    .optional()
    .nullable(),
  enable_notifications: z
    .boolean()
    .optional()
    .default(true),
  enable_2fa: z
    .boolean()
    .optional()
    .default(false),
  allow_guest_checkout: z
    .boolean()
    .optional()
    .default(true),
  auto_approve_shops: z
    .boolean()
    .optional()
    .default(false),
});

// Type exports
export type CreateOrganizationData = z.infer<typeof createOrganizationSchema>;
export type UpdateOrganizationData = z.infer<typeof updateOrganizationSchema>;
export type OrganizationSettingsData = z.infer<typeof organizationSettingsSchema>;