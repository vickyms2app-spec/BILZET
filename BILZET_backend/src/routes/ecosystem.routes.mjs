import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.mjs';
import ecosystemController from '../controllers/ecosystem.controller.mjs';

const router = Router();

router.use(authMiddleware);

router.get('/me', ecosystemController.getMyEcosystem);

// Business Owner registration & resubmission (Super Admin approval required)
router.post('/business/apply', ecosystemController.applyBusinessRegistration);
router.put('/business/apply', ecosystemController.applyBusinessRegistration);

// CA Connect registration / resubmission & workspace activation
router.post('/ca/apply', ecosystemController.applyCaConnect);
router.put('/ca/apply', ecosystemController.applyCaConnect);
router.post('/ca/activate-workspace', ecosystemController.activateCaWorkspace);

// Dealer Connect registration / resubmission & approved-only dashboard
router.post('/dealer/apply', ecosystemController.applyDealerConnect);
router.put('/dealer/apply', ecosystemController.applyDealerConnect);
router.get('/dealer/dashboard', ecosystemController.getDealerDashboard);
router.post('/dealer/referrals', ecosystemController.createDealerReferral);
router.post('/dealer/payouts', ecosystemController.requestDealerPayout);

export default router;
