import { z } from 'zod';

/**
 * UUID validation schema
 */
export const uuidSchema = z
  .string()
  .uuid('Invalid UUID format');

/**
 * Slug validation schema
 */
export const slugSchema = z
  .string()
  .min(1, 'Slug is required')
  .max(255, 'Slug is too long')
  .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens');

/**
 * Currency code validation schema (ISO 4217)
 */
export const currencySchema = z
  .string()
  .length(3, 'Currency code must be 3 characters')
  .regex(/^[A-Z]{3}$/, 'Currency code must be 3 uppercase letters');

/**
 * Common currency codes enum
 */
export const currencyEnum = z.enum([
  'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CNY', 'INR', 'BRL', 'MXN'
]);

/**
 * Timezone validation schema
 */
export const timezoneSchema = z
  .string()
  .min(1, 'Timezone is required');

/**
 * Common timezones enum
 */
export const timezoneEnum = z.enum([
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Dubai',
  'Australia/Sydney',
  'Pacific/Auckland',
]);

/**
 * Email validation schema
 */
export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address');

/**
 * Phone number validation schema
 */
export const phoneSchema = z
  .string()
  .regex(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
  .optional()
  .nullable();

/**
 * URL validation schema
 */
export const urlSchema = z
  .string()
  .url('Please enter a valid URL')
  .optional()
  .nullable()
  .or(z.literal(''));

/**
 * Domain validation schema
 */
export const domainSchema = z
  .string()
  .regex(/^([a-z0-9-]+\.)*[a-z0-9-]+\.[a-z]{2,}$/, 'Please enter a valid domain')
  .optional()
  .nullable()
  .or(z.literal(''));

/**
 * Pagination schema
 */
export const paginationSchema = z.object({
  page: z
    .number()
    .int()
    .min(1, 'Page must be at least 1')
    .optional()
    .default(1),
  per_page: z
    .number()
    .int()
    .min(1, 'Per page must be at least 1')
    .max(100, 'Per page cannot exceed 100')
    .optional()
    .default(12),
  sort_by: z
    .string()
    .optional(),
  sort_order: z
    .enum(['asc', 'desc'])
    .optional()
    .default('desc'),
});

/**
 * Date range schema
 */
export const dateRangeSchema = z.object({
  start_date: z
    .string()
    .datetime({ message: 'Invalid start date format' })
    .or(z.date()),
  end_date: z
    .string()
    .datetime({ message: 'Invalid end date format' })
    .or(z.date()),
}).refine((data) => {
  const start = new Date(data.start_date);
  const end = new Date(data.end_date);
  return start <= end;
}, {
  message: 'End date must be after start date',
  path: ['end_date'],
});

/**
 * File upload schema
 */
export const fileUploadSchema = z.object({
  name: z.string(),
  size: z
    .number()
    .max(10 * 1024 * 1024, 'File size cannot exceed 10MB'),
  type: z.string(),
});

/**
 * Image upload schema
 */
export const imageUploadSchema = fileUploadSchema.extend({
  type: z
    .string()
    .regex(/^image\/(jpeg|jpg|png|gif|webp)$/, 'File must be an image (JPEG, PNG, GIF, or WebP)'),
});

/**
 * Address schema
 */
export const addressSchema = z.object({
  street: z
    .string()
    .max(255, 'Street address is too long')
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
});

/**
 * Money/price validation schema
 */
export const moneySchema = z
  .number()
  .min(0, 'Amount cannot be negative')
  .max(999999.99, 'Amount is too large')
  .multipleOf(0.01, 'Amount must have at most 2 decimal places');

/**
 * Percentage validation schema
 */
export const percentageSchema = z
  .number()
  .min(0, 'Percentage cannot be negative')
  .max(100, 'Percentage cannot exceed 100');

// Type exports
export type UUID = z.infer<typeof uuidSchema>;
export type Slug = z.infer<typeof slugSchema>;
export type Currency = z.infer<typeof currencyEnum>;
export type Timezone = z.infer<typeof timezoneEnum>;
export type PaginationParams = z.infer<typeof paginationSchema>;
export type DateRange = z.infer<typeof dateRangeSchema>;
export type FileUpload = z.infer<typeof fileUploadSchema>;
export type ImageUpload = z.infer<typeof imageUploadSchema>;
export type Address = z.infer<typeof addressSchema>;
export type Money = z.infer<typeof moneySchema>;
export type Percentage = z.infer<typeof percentageSchema>;