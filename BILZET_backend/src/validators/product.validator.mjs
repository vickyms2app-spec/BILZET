import { z } from 'zod';
import { PRODUCT_UNITS } from '../utils/constants.mjs';

export const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required').trim(),
  sku: z.string().min(1, 'SKU is required').trim().toUpperCase(),
  barcode: z.string().trim().optional().nullable(),
  category: z.string().trim().optional().nullable(),
  categoryId: z.string().trim().optional().nullable(),
  brand: z.string().trim().optional().nullable(),
  description: z.string().trim().optional().nullable(),
  unit: z
    .preprocess(
      (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
      z.enum(PRODUCT_UNITS)
    )
    .optional()
    .default('piece'),
  purchasePrice: z.number().nonnegative('Purchase price cannot be negative'),
  sellingPrice: z.number().nonnegative('Selling price cannot be negative'),
  gstRate: z.number().min(0).max(100).optional(),
  isTaxInclusive: z.boolean().optional().default(true),
  pricingMethod: z.string().optional().default('INCLUSIVE'),
  hsnCode: z.string().trim().optional().nullable(),
  hsn: z.string().trim().optional().nullable(),
  stock: z.number().min(0, 'Initial stock cannot be negative').optional().default(0),
  minimumStock: z.number().min(0).optional().default(5),
  isActive: z.boolean().optional().default(true),
  businessId: z.string().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const queryProductSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  search: z.string().optional(),
  category: z.string().optional(),
  isActive: z.string().optional(),
  minPrice: z.string().optional(),
  maxPrice: z.string().optional(),
  lowStock: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional()
});

export default {
  createProductSchema,
  updateProductSchema,
  queryProductSchema
};
