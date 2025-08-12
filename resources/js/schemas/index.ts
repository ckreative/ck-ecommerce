/**
 * Central export file for all validation schemas
 * This file provides a single import point for all schemas and types
 */

// Auth schemas
export {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type LoginFormData,
  type RegisterFormData,
  type ForgotPasswordFormData,
  type ResetPasswordFormData,
} from './auth';

// Organization schemas
export {
  createOrganizationSchema,
  updateOrganizationSchema,
  organizationSettingsSchema,
  type CreateOrganizationData,
  type UpdateOrganizationData,
  type OrganizationSettingsData,
} from './organization';

// Shop schemas
export {
  shopTypeEnum,
  createShopSchema,
  updateShopSchema,
  shopSettingsSchema,
  shopProductSchema,
  type ShopType,
  type CreateShopData,
  type UpdateShopData,
  type ShopSettingsData,
  type ShopProductData,
} from './shop';

// User schemas
export {
  userRoleEnum,
  profileUpdateSchema,
  passwordChangeSchema,
  userSettingsSchema,
  createUserSchema,
  updateUserSchema,
  inviteUserSchema,
  twoFactorSetupSchema,
  twoFactorVerifySchema,
  type UserRole,
  type ProfileUpdateData,
  type PasswordChangeData,
  type UserSettingsData,
  type CreateUserData,
  type UpdateUserData,
  type InviteUserData,
  type TwoFactorSetupData,
  type TwoFactorVerifyData,
} from './user';

// Product schemas
export {
  productStatusEnum,
  stockStatusEnum,
  baseProductSchema,
  createProductSchema,
  updateProductSchema,
  productFilterSchema,
  bulkArchiveSchema,
  bulkRestoreSchema,
  validateProductForm,
  validateProductUpdate,
  validateProductFilters,
  type ProductStatus,
  type StockStatus,
  type CreateProductData,
  type UpdateProductData,
  type ProductFilterData,
  type ProductDisplay,
  type BulkArchiveData,
  type BulkRestoreData,
} from './product';

// Common schemas and utilities
export {
  uuidSchema,
  slugSchema,
  currencySchema,
  currencyEnum,
  timezoneSchema,
  timezoneEnum,
  emailSchema,
  phoneSchema,
  urlSchema,
  domainSchema,
  paginationSchema,
  dateRangeSchema,
  fileUploadSchema,
  imageUploadSchema,
  addressSchema,
  moneySchema,
  percentageSchema,
  type UUID,
  type Slug,
  type Currency,
  type Timezone,
  type PaginationParams,
  type DateRange,
  type FileUpload,
  type ImageUpload,
  type Address,
  type Money,
  type Percentage,
} from './common';