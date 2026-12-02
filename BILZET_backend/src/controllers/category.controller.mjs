import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import prisma from '../config/prisma.mjs';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.mjs';
import { requireTenantId, assertTenantOwnership } from '../middleware/auth.middleware.mjs';

export const getCategories = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query, 100);
  const where = {};

  const activeBusinessId = requireTenantId(req);
  if (activeBusinessId) {
    where.businessId = activeBusinessId;
  }

  if (req.query.isActive !== undefined) {
    where.isActive = req.query.isActive === 'true';
  }
  if (req.query.search) {
    where.name = { contains: req.query.search, mode: 'insensitive' };
  }

  const [categories, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { products: true } },
      },
    }),
    prisma.category.count({ where }),
  ]);

  const mapped = categories.map((c) => ({
    ...c,
    _id: c.id,
    defaultGstRate: Number(c.defaultGstRate !== undefined && c.defaultGstRate !== null ? c.defaultGstRate : 18),
    productCount: c._count?.products || 0,
  }));

  return sendResponse(
    res,
    200,
    { categories: mapped },
    'Categories fetched successfully',
    buildPaginationMeta(total, page, limit)
  );
});

export const getCategoryById = asyncHandler(async (req, res) => {
  const category = await prisma.category.findUnique({
    where: { id: req.params.id },
  });
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  assertTenantOwnership(req, category.businessId, 'Category');
  return sendResponse(res, 200, {
    category: {
      ...category,
      _id: category.id,
      defaultGstRate: Number(category.defaultGstRate !== undefined && category.defaultGstRate !== null ? category.defaultGstRate : 18),
    }
  }, 'Category fetched successfully');
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, isActive, defaultGstRate, default_gst_rate } = req.body;
  const trimmedName = name?.trim();
  const activeBusinessId = requireTenantId(req) || req.body.businessId;
  if (!activeBusinessId) {
    throw ApiError.forbidden('Business store context is required');
  }

  const rawGstRate = defaultGstRate !== undefined ? defaultGstRate : default_gst_rate;
  const parsedGstRate = rawGstRate !== undefined && rawGstRate !== null && !isNaN(Number(rawGstRate))
    ? Number(rawGstRate)
    : 18;

  const existing = await prisma.category.findFirst({
    where: {
      name: { equals: trimmedName, mode: 'insensitive' },
      ...(activeBusinessId ? { businessId: activeBusinessId } : {}),
    },
  });
  if (existing) {
    throw ApiError.conflict(`Category '${trimmedName}' already exists`);
  }

  const category = await prisma.category.create({
    data: {
      name: trimmedName,
      description: description?.trim() || '',
      defaultGstRate: parsedGstRate,
      isActive: isActive !== undefined ? isActive : true,
      businessId: activeBusinessId,
    },
  });

  return sendResponse(res, 201, {
    category: {
      ...category,
      _id: category.id,
      defaultGstRate: Number(category.defaultGstRate !== undefined && category.defaultGstRate !== null ? category.defaultGstRate : 18),
    }
  }, 'Category created successfully');
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, isActive, defaultGstRate, default_gst_rate } = req.body;

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw ApiError.notFound('Category not found');
  }
  assertTenantOwnership(req, existing.businessId, 'Category');

  const trimmedName = name !== undefined ? name.trim() : undefined;
  if (trimmedName && trimmedName.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await prisma.category.findFirst({
      where: {
        name: { equals: trimmedName, mode: 'insensitive' },
        ...(existing.businessId ? { businessId: existing.businessId } : {}),
      },
    });
    if (duplicate && duplicate.id !== id) {
      throw ApiError.conflict(`Category '${trimmedName}' already exists`);
    }
  }

  const rawGstRate = defaultGstRate !== undefined ? defaultGstRate : default_gst_rate;

  const category = await prisma.category.update({
    where: { id },
    data: {
      ...(trimmedName && { name: trimmedName }),
      ...(description !== undefined && { description: description.trim() }),
      ...(isActive !== undefined && { isActive }),
      ...(rawGstRate !== undefined && rawGstRate !== null && !isNaN(Number(rawGstRate)) && { defaultGstRate: Number(rawGstRate) }),
    },
  });

  return sendResponse(res, 200, {
    category: {
      ...category,
      _id: category.id,
      defaultGstRate: Number(category.defaultGstRate !== undefined && category.defaultGstRate !== null ? category.defaultGstRate : 18),
    }
  }, 'Category updated successfully');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw ApiError.notFound('Category not found');
  }
  assertTenantOwnership(req, existing.businessId, 'Category');

  // Safe deletion check: cannot delete category if any active or inactive products are assigned to it
  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw ApiError.badRequest('This category contains products and cannot be deleted. Reassign the products first.');
  }

  await prisma.category.delete({ where: { id } });
  return sendResponse(res, 200, {}, 'Category deleted successfully');
});

export default {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
