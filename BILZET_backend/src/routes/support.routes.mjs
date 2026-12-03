import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware.mjs';
import { superAdminMiddleware } from '../middleware/superAdmin.middleware.mjs';
import supportController from '../controllers/support.controller.mjs';

const router = Router();

router.use(authMiddleware);

// User-side tickets (all workspaces)
router.post('/tickets', supportController.createTicket);
router.get('/tickets', supportController.getMyTickets);
router.get('/tickets/:id', supportController.getTicketById);
router.post('/tickets/:id/reply', supportController.replyToTicket);

// Super Admin communication center
router.get('/admin/tickets', superAdminMiddleware, supportController.adminListTickets);
router.patch('/admin/tickets/:id', superAdminMiddleware, supportController.adminUpdateTicket);

export default router;
