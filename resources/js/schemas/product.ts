import { z } from 'zod';
import { uuidSchema } from './common';

/**
 * Product status enum
 */
export const productStatusEnum = z.enum(['active', 'inactive', 'draft']);
export type ProductStatus = z.infer<typeof productStatusEnum>;

/**
 * Product stock status enum
 */
export const stockStatusEnum = z.enum(['in_stock', 'low_stock', 'out_of_stock', 'unlimited']);
export type StockStatus = z.infer<typeof stockStatusEnum>;

/**
 * Base product schema with core fields
 */
export const baseProductSchema = z.object({
  name: z.string()
    .min(1, 'Product name is required')
    .max(255, 'Product name must not exceed 255 characters'),
    
  sku: z.string()
    .min(1, 'SKU is required')
    .max(100, 'SKU must not exceed 100 characters')
    .regex(/^[A-Z0-9\-_]+$/i, 'SKU can only contain letters, numbers, hyphens, and underscores'),
    
  description: z.string()
    .optional()
    .nullable(),
    
  price: z.coerce.number()
    .min(0, 'Price must be 0 or greater')
    .max(999999.99, 'Price cannot exceed $999,999.99'),
    
  cost: z.coerce.number()
    .min(0, 'Cost must be 0 or greater')
    .max(999999.99, 'Cost cannot exceed $999,999.99')
    .optional()
    .nullable(),
    
  stock_quantity: z.coerce.number()
    .int('Stock quantity must be a whole number')
    .min(0, 'Stock quantity cannot be negative')
    .optional()
    .nullable(),
    
  low_stock_threshold: z.coerce.number()
    .int('Low stock threshold must be a whole number')
    .min(0, 'Low stock threshold cannot be negative')
    .default(10),
    
  status: productStatusEnum.default('draft'),
  
  category_id: uuidSchema
    .optional()
    .nullable(),
    
  track_inventory: z.boolean().default(true),
  
  allow_backorder: z.boolean().default(false),
  
  is_archived: z.boolean().default(false),
});

/**
 * Create product schema - for new products
 */
export const createProductSchema = baseProductSchema.extend({
  // Design IDs for multi-select
  design_ids: z.array(uuidSchema).optional().default([]),
});

/**
 * Update product schema - for editing existing products
 */
export const updateProductSchema = baseProductSchema.extend({
  // Design IDs for multi-select
  design_ids: z.array(uuidSchema).optional().default([]),
  
  // Archive functionality
  archived_at: z.date().optional().nullable(),
  archived_by: uuidSchema.optional().nullable(),
});

/**
 * Product filter schema for search/filtering
 */
export const productFilterSchema = z.object({
  search: z.string().optional(),
  status: productStatusEnum.optional(),
  stock_status: stockStatusEnum.optional(),
  category_id: uuidSchema.optional(),
  show_archived: z.boolean().default(false),
  sort_by: z.enum(['name', 'sku', 'price', 'stock_quantity', 'status', 'created_at']).default('created_at'),
  sort_order: z.enum(['asc', 'desc']).default('desc'),
  per_page: z.coerce.number().int().min(5).max(100).default(15),
});

/**
 * Product form data types
 */
export type CreateProductData = z.infer<typeof createProductSchema>;
export type UpdateProductData = z.infer<typeof updateProductSchema>;
export type ProductFilterData = z.infer<typeof productFilterSchema>;

/**
 * Product display interface (for UI components)
 */
export interface ProductDisplay {
  id: string;
  name: string;
  sku: string;
  description?: string;
  price: number;
  cost?: number;
  stock_quantity: number;
  low_stock_threshold: number;
  status: ProductStatus;
  stock_status: StockStatus;
  track_inventory: boolean;
  allow_backorder: boolean;
  is_archived: boolean;
  formatted_price: string;
  created_at: string;
  updated_at: string;
  category?: {
    id: string;
    name: string;
  };
  designs?: Array<{
    id: string;
    name: string;
    status: string;
  }>;
}

/**
 * Bulk action schemas
 */
export const bulkArchiveSchema = z.object({
  product_ids: z.array(uuidSchema).min(1, 'At least one product must be selected'),
});

export const bulkRestoreSchema = z.object({
  product_ids: z.array(uuidSchema).min(1, 'At least one product must be selected'),
});

export type BulkArchiveData = z.infer<typeof bulkArchiveSchema>;
export type BulkRestoreData = z.infer<typeof bulkRestoreSchema>;

/**
 * Product validation utility functions
 */
export const validateProductForm = (data: unknown) => {
  return createProductSchema.safeParse(data);
};

export const validateProductUpdate = (data: unknown) => {
  return updateProductSchema.safeParse(data);
};

export const validateProductFilters = (data: unknown) => {
  return productFilterSchema.safeParse(data);
};