import { Router } from 'express';
import categoryController from '../controllers/category.controller.mjs';
import { authMiddleware } from '../middleware/auth.middleware.mjs';
import { requirePermission } from '../middleware/permission.middleware.mjs';
import { validate } from '../middleware/validate.middleware.mjs';
import {
  createCategorySchema,
  updateCategorySchema
} from '../validators/category.validator.mjs';

const router = Router();

router.use(authMiddleware);

router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategoryById);

router.post(
  '/',
  requirePermission('inventory.create'),
  validate(createCategorySchema),
  categoryController.createCategory
);
router.patch(
  '/:id',
  requirePermission('inventory.edit'),
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.delete(
  '/:id',
  requirePermission('inventory.delete'),
  categoryController.deleteCategory
);

export default router;
