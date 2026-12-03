import { Router } from 'express';
import superAdminController from '../controllers/superAdmin.controller.mjs';
import { authMiddleware } from '../middleware/auth.middleware.mjs';
import { superAdminMiddleware } from '../middleware/superAdmin.middleware.mjs';

const router = Router();

// Strictly protect all super admin routes with both JWT auth and superAdmin check
router.use(authMiddleware);
router.use(superAdminMiddleware);

// Overview stats & Platform Dashboard
router.get('/overview', superAdminController.getOverviewStats);
router.get('/platform-dashboard', superAdminController.getPlatformDashboard);

// User management
router.get('/users', superAdminController.getUsers);
router.patch('/users/:id/status', superAdminController.updateUserStatus);
router.patch('/users/:id/role', superAdminController.updateUserRole);
router.post('/users/:id/reset-password', superAdminController.resetUserPassword);

// Business management
router.get('/businesses', superAdminController.getBusinesses);
router.patch('/businesses/:id/status', superAdminController.updateBusinessStatus);

// Subscription & Payment management
router.get('/subscriptions', superAdminController.getSubscriptions);
router.patch('/subscriptions/:id', superAdminController.updateSubscription);
router.get('/payments', superAdminController.getPayments);

// Audit logs
router.get('/audit-logs', superAdminController.getAuditLogs);

// Dealer offer management
router.get('/dealer-offers', superAdminController.getDealerOffers);
router.post('/dealer-offers', superAdminController.createDealerOffer);
router.patch('/dealer-offers/:id', superAdminController.updateDealerOffer);
router.delete('/dealer-offers/:id', superAdminController.deleteDealerOffer);

// Global customer directory
router.get('/customers', superAdminController.getAllCustomers);

// Global platform configuration (announcements, maintenance)
router.get('/config', superAdminController.getAppConfig);
router.patch('/config', superAdminController.updateAppConfig);

// Business Ecosystem (Business Registrations, CA Connect, Dealer Connect, Commissions, Payouts)
router.get('/ecosystem/overview', superAdminController.getEcosystemOverview);
router.patch('/ecosystem/business/:id/review', superAdminController.reviewBusinessApplication);
router.patch('/ecosystem/ca/:id/review', superAdminController.reviewCaApplication);
router.patch('/ecosystem/dealer/:id/review', superAdminController.reviewDealerApplication);
router.patch('/ecosystem/partner-categories/:id', superAdminController.updatePartnerCategoryConfig);
router.patch('/ecosystem/commissions/:id', superAdminController.updatePartnerCommissionStatus);
router.patch('/ecosystem/payouts/:id', superAdminController.processPartnerPayout);

export default router;
