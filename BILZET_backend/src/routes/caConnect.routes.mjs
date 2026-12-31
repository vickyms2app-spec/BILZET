import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.mjs';
import { superAdminMiddleware } from '../middleware/superAdmin.middleware.mjs';
import * as caConnectController from '../controllers/caConnect.controller.mjs';
import caPortalController from '../controllers/caPortal.controller.mjs';

const router = Router();

// All routes require user authentication
router.use(authMiddleware);

// Status check (Super Admin only for CA Connect management)
router.get('/status', superAdminMiddleware, caConnectController.getStatus);

// CA Connect & Invoice History Synchronization Endpoints (CA Portal & discrepancy resolution)
router.get('/stores', caPortalController.getAuthorizedStores);
router.get('/invoices', caPortalController.getInvoices);
router.get('/invoices/:id/audit-trail', caPortalController.getInvoiceAuditTrail);
router.get('/invoices/:id/activity', caPortalController.getInvoiceAuditTrail);
router.get('/invoices/:id/credit-notes', caPortalController.getInvoiceCreditNotes);
router.get('/invoices/:id', caPortalController.getInvoiceById);
router.get('/activity', caPortalController.getStoreActivity);
router.get('/credit-notes', caPortalController.getCreditNotes);
router.get('/financial-summary', caPortalController.getFinancialSummary);

// Purchases, Payments, Expenses, Inventory
router.get('/purchases', caPortalController.getPurchases);
router.get('/payments', caPortalController.getPayments);
router.get('/expenses', caPortalController.getExpenses);
router.get('/inventory', caPortalController.getInventory);

// Tasks & Discrepancies
router.get('/tasks', caPortalController.getTasks);
router.get('/discrepancies', caPortalController.getDiscrepancies);
router.post('/discrepancies/:id/resolve', caPortalController.resolveDiscrepancy);
router.patch('/discrepancies/:id/resolve', caPortalController.resolveDiscrepancy);
router.post('/discrepancies/:id/approve', caPortalController.approveInvoiceCorrection);
router.patch('/discrepancies/:id/approve', caPortalController.approveInvoiceCorrection);
router.post('/discrepancies/:id/reject', caPortalController.rejectInvoiceCorrection);
router.patch('/discrepancies/:id/reject', caPortalController.rejectInvoiceCorrection);

// Documents & Period Closings
router.get('/documents', caPortalController.getDocuments);
router.get('/period-closings', caPortalController.getPeriodClosings);

// CA Connect management endpoints — strictly Super Admin only
router.use(superAdminMiddleware);

router.get('/', caConnectController.getConnectedAccountants);
router.get('/accountants', caConnectController.getConnectedAccountants);
router.post('/invite', caConnectController.inviteAccountant);
router.delete('/:id', caConnectController.revokeAccountant);
router.delete('/invite/:id', caConnectController.revokeAccountant);

export default router;
