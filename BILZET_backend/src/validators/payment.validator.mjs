import { z } from 'zod';
import { PAYMENT_METHODS } from '../utils/constants.mjs';

export const collectCreditPaymentSchema = z.object({
  customerId: z.string().trim().min(1, 'Customer ID is required'),
  saleId: z.string().trim().min(1).optional(),
  businessId: z.string().trim().min(1).optional(),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  method: z.enum(PAYMENT_METHODS),
  referenceNumber: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const supplierPaymentSchema = z.object({
  supplierId: z.string().trim().min(1, 'Supplier ID is required'),
  businessId: z.string().trim().min(1).optional(),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  method: z.enum(PAYMENT_METHODS),
  referenceNumber: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export default {
  collectCreditPaymentSchema,
  supplierPaymentSchema,
};
