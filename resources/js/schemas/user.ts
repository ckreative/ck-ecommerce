import { z } from 'zod';
import { emailSchema } from './common';

/**
 * User role enum
 */
export const userRoleEnum = z.enum([
  'super_admin',
  'admin',
  'shop_admin',
  'user'
]);

/**
 * Profile update validation schema
 */
export const profileUpdateSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name is too long'),
  email: emailSchema,
  phone: z
    .string()
    .regex(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
  avatar: z
    .string()
    .url('Please enter a valid URL for the avatar')
    .optional()
    .nullable()
    .or(z.literal('')),
  bio: z
    .string()
    .max(500, 'Bio is too long')
    .optional()
    .nullable(),
});

/**
 * Password change validation schema
 */
export const passwordChangeSchema = z.object({
  current_password: z
    .string()
    .min(1, 'Current password is required'),
  new_password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  new_password_confirmation: z
    .string()
    .min(1, 'Please confirm your new password'),
}).refine((data) => data.new_password === data.new_password_confirmation, {
  message: "Passwords don't match",
  path: ['new_password_confirmation'],
}).refine((data) => data.current_password !== data.new_password, {
  message: "New password must be different from current password",
  path: ['new_password'],
});

/**
 * User settings validation schema
 */
export const userSettingsSchema = z.object({
  language: z
    .enum(['en', 'es', 'fr', 'de', 'pt', 'ja', 'zh'])
    .optional()
    .default('en'),
  timezone: z
    .string()
    .min(1, 'Timezone is required'),
  date_format: z
    .enum(['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'])
    .optional()
    .default('MM/DD/YYYY'),
  time_format: z
    .enum(['12', '24'])
    .optional()
    .default('12'),
  notifications: z.object({
    email: z.boolean().optional().default(true),
    push: z.boolean().optional().default(false),
    sms: z.boolean().optional().default(false),
  }).optional(),
  privacy: z.object({
    profile_visible: z.boolean().optional().default(true),
    email_visible: z.boolean().optional().default(false),
    activity_visible: z.boolean().optional().default(true),
  }).optional(),
});

/**
 * Create user validation schema (for admins)
 */
export const createUserSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name is too long'),
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  role: userRoleEnum
    .optional()
    .default('user'),
  is_active: z
    .boolean()
    .optional()
    .default(true),
  email_verified: z
    .boolean()
    .optional()
    .default(false),
});

/**
 * Update user validation schema (for admins)
 */
export const updateUserSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name is too long'),
  email: emailSchema,
  role: userRoleEnum,
  is_active: z.boolean(),
  email_verified: z.boolean(),
  phone: z
    .string()
    .regex(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .optional()
    .nullable()
    .or(z.literal('')),
});

/**
 * Invite user validation schema
 */
export const inviteUserSchema = z.object({
  email: emailSchema,
  role: userRoleEnum
    .optional()
    .default('user'),
  organization_id: z
    .string()
    .uuid('Invalid organization ID')
    .optional(),
  shop_id: z
    .string()
    .uuid('Invalid shop ID')
    .optional(),
  message: z
    .string()
    .max(500, 'Message is too long')
    .optional()
    .nullable(),
});

/**
 * Two-factor authentication setup schema
 */
export const twoFactorSetupSchema = z.object({
  password: z
    .string()
    .min(1, 'Password is required to enable 2FA'),
  code: z
    .string()
    .length(6, 'Verification code must be 6 digits')
    .regex(/^\d{6}$/, 'Verification code must contain only numbers'),
});

/**
 * Two-factor authentication verification schema
 */
export const twoFactorVerifySchema = z.object({
  code: z
    .string()
    .length(6, 'Verification code must be 6 digits')
    .regex(/^\d{6}$/, 'Verification code must contain only numbers'),
});

// Type exports
export type UserRole = z.infer<typeof userRoleEnum>;
export type ProfileUpdateData = z.infer<typeof profileUpdateSchema>;
export type PasswordChangeData = z.infer<typeof passwordChangeSchema>;
export type UserSettingsData = z.infer<typeof userSettingsSchema>;
export type CreateUserData = z.infer<typeof createUserSchema>;
export type UpdateUserData = z.infer<typeof updateUserSchema>;
export type InviteUserData = z.infer<typeof inviteUserSchema>;
export type TwoFactorSetupData = z.infer<typeof twoFactorSetupSchema>;
export type TwoFactorVerifyData = z.infer<typeof twoFactorVerifySchema>;