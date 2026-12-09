import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import prisma from '../config/prisma.mjs';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.mjs';
import { generateBarcodeBuffer, generateBarcodeString } from '../utils/generateBarcode.mjs';
import { recordCreationHistory } from '../services/audit.service.mjs';
import realtimeService from '../services/realtime.service.mjs';
import { requireTenantId, assertTenantOwnership } from '../middleware/auth.middleware.mjs';

const mapProduct = (p) => {
  if (!p) return null;
  const hsn = p.hsnCode || p.hsn || null;
  const isInc = p.isTaxInclusive !== undefined ? Boolean(p.isTaxInclusive) : (p.pricingMethod === 'INCLUSIVE');
  const availableStock = Number(p.stock ?? p.stockQuantity ?? 0);
  const minimumStock = Number(p.minimumStock ?? 5);
  const soldQuantity = Array.isArray(p.saleItems)
    ? p.saleItems.reduce((acc, si) => acc + Number(si.quantity || 0), 0)
    : Number(p.soldQuantity || 0);
  const unitPrice = Number(p.sellingPrice || p.purchasePrice || 0);
  const stockValue = Number((availableStock * unitPrice).toFixed(2));
  const lowStockStatus =
    availableStock <= 0
      ? 'OUT_OF_STOCK'
      : availableStock <= minimumStock
      ? 'LOW_STOCK'
      : 'IN_STOCK';

  return {
    ...p,
    _id: p.id,
    categoryId: p.categoryId || p.category?.id || null,
    category: p.category ? { ...p.category, _id: p.category.id } : null,
    stock: availableStock,
    currentStock: availableStock,
    availableStock,
    minimumStock,
    soldQuantity,
    lowStockStatus,
    stockValue,
    sellingPrice: Number(p.sellingPrice),
    purchasePrice: Number(p.purchasePrice),
    gstRate: Number(p.gstRate),
    unit: p.unit || 'piece',
    isTaxInclusive: isInc,
    pricingMethod: p.pricingMethod || (isInc ? 'INCLUSIVE' : 'EXCLUSIVE'),
    hsnCode: hsn,
    hsn,
  };
};

export const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const where = {};

  const activeBusinessId = requireTenantId(req);
  if (activeBusinessId) {
    where.businessId = activeBusinessId;
  }

  if (req.query.categoryId) where.categoryId = req.query.categoryId;
  if (req.query.isActive !== undefined) where.isActive = req.query.isActive === 'true';

  if (req.query.search) {
    where.OR = [
      { name: { contains: req.query.search, mode: 'insensitive' } },
      { sku: { contains: req.query.search, mode: 'insensitive' } },
      { barcode: { contains: req.query.search, mode: 'insensitive' } },
      { brand: { contains: req.query.search, mode: 'insensitive' } },
    ];
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true } },
        saleItems: { select: { quantity: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return sendResponse(
    res,
    200,
    { products: products.map(mapProduct) },
    'Products fetched successfully',
    buildPaginationMeta(total, page, limit)
  );
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: {
      category: { select: { id: true, name: true } },
      saleItems: { select: { quantity: true } },
    },
  });
  if (!product) {
    throw ApiError.notFound('Product not found');
  }
  assertTenantOwnership(req, product.businessId, 'Product');
  return sendResponse(res, 200, { product: mapProduct(product) }, 'Product fetched successfully');
});

export const getProductByBarcode = asyncHandler(async (req, res) => {
  const activeBusinessId = requireTenantId(req) || req.query.businessId;
  if (!activeBusinessId) {
    throw ApiError.forbidden('Business store context is required');
  }
  const rawBarcode = String(req.params.barcode || '').trim();
  if (!rawBarcode) {
    throw ApiError.badRequest('Barcode is required');
  }

  const product = await prisma.product.findFirst({
    where: {
      barcode: rawBarcode,
      businessId: activeBusinessId,
    },
    include: {
      category: { select: { id: true, name: true } },
      saleItems: { select: { quantity: true } },
    },
  });
  if (!product) {
    throw ApiError.notFound(`No product found with barcode '${rawBarcode}'`);
  }
  if (!product.isActive) {
    throw ApiError.conflict(`Product '${product.name}' with barcode '${rawBarcode}' is inactive in Inventory`);
  }
  return sendResponse(res, 200, { product: mapProduct(product) }, 'Product fetched successfully');
});

export const getLowStockProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const activeBusinessId = requireTenantId(req);

  // Products where stock <= minimumStock
  const allActive = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(activeBusinessId ? { businessId: activeBusinessId } : {}),
    },
    include: {
      category: { select: { id: true, name: true } },
      saleItems: { select: { quantity: true } },
    },
    orderBy: { stock: 'asc' },
  });

  const lowStock = allActive.filter((p) => p.stock <= p.minimumStock);
  const total = lowStock.length;
  const paginated = lowStock.slice(skip, skip + limit);

  return sendResponse(
    res,
    200,
    { products: paginated.map(mapProduct) },
    'Low stock products fetched successfully',
    buildPaginationMeta(total, page, limit)
  );
});

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    sku,
    barcode,
    categoryId,
    category,
    brand,
    unit = 'piece',
    purchasePrice = 0,
    sellingPrice,
    gstRate,
    stock = 0,
    minimumStock = 5,
    businessId,
  } = req.body;

  const activeBusinessId = requireTenantId(req) || businessId;
  if (!activeBusinessId) {
    throw ApiError.forbidden('Business store context is required');
  }

  const resolvedCategoryId = categoryId || category || undefined;

  let effectiveGstRate = gstRate;
  if (effectiveGstRate === undefined || effectiveGstRate === null) {
    if (resolvedCategoryId) {
      const cat = await prisma.category.findUnique({ where: { id: resolvedCategoryId } });
      if (cat && cat.defaultGstRate !== undefined && cat.defaultGstRate !== null) {
        effectiveGstRate = Number(cat.defaultGstRate);
      }
    }
  }
  if (effectiveGstRate === undefined || effectiveGstRate === null || isNaN(Number(effectiveGstRate))) {
    effectiveGstRate = 18;
  } else {
    effectiveGstRate = Number(effectiveGstRate);
  }

  const existingSku = await prisma.product.findFirst({
    where: {
      sku: sku.toUpperCase(),
      ...(activeBusinessId ? { businessId: activeBusinessId } : {}),
    },
  });
  if (existingSku) {
    throw ApiError.conflict(`Product with SKU '${sku}' already exists`);
  }

  const normalizedBarcode =
    barcode !== undefined && barcode !== null ? String(barcode).trim() : '';

  if (normalizedBarcode) {
    const existingBarcode = await prisma.product.findFirst({
      where: {
        barcode: normalizedBarcode,
        businessId: activeBusinessId,
      },
    });
    if (existingBarcode) {
      throw ApiError.conflict(`Product with barcode '${normalizedBarcode}' already exists in this business`);
    }
  }

  const product = await prisma.product.create({
    data: {
      name,
      sku: sku.toUpperCase(),
      barcode: normalizedBarcode || generateBarcodeString(),
      categoryId: resolvedCategoryId,
      brand,
      unit,
      purchasePrice,
      sellingPrice,
      gstRate: effectiveGstRate,
      isTaxInclusive: req.body.isTaxInclusive !== undefined ? Boolean(req.body.isTaxInclusive) : (req.body.pricingMethod !== 'EXCLUSIVE'),
      pricingMethod: req.body.pricingMethod || (req.body.isTaxInclusive === false ? 'EXCLUSIVE' : 'INCLUSIVE'),
      hsnCode: req.body.hsnCode || req.body.hsn || null,
      stock: Number(stock),
      minimumStock: Number(minimumStock),
      businessId: activeBusinessId,
    },
    include: { category: true },
  });

  await recordCreationHistory({
    userId: req.user?.id,
    businessId: activeBusinessId,
    action: 'PRODUCT_CREATED',
    entity: 'PRODUCT',
    entityId: product.id,
    details: { name: product.name, sku: product.sku, stock: product.stock },
  });

  if (stock > 0) {
    await prisma.stockTransaction.create({
      data: {
        businessId: activeBusinessId,
        productId: product.id,
        type: 'INITIAL',
        quantity: Number(stock),
        previousStock: 0,
        newStock: Number(stock),
        reason: 'Initial stock recorded during creation',
      },
    });
  }

  try {
    realtimeService.broadcastBusinessEvent(activeBusinessId, 'PRODUCT_CREATED', {
      product: mapProduct(product),
    }, { userId: req.user?.id, action: 'PRODUCT_CREATED' });
    if (stock > 0) {
      realtimeService.broadcastBusinessEvent(activeBusinessId, 'STOCK_ADJUSTED', {
        reason: 'Initial stock recorded during creation',
        items: [{ productId: product.id, quantity: Number(stock) }],
      }, { userId: req.user?.id, action: 'STOCK_ADJUSTED' });
    }
  } catch (_) {}

  return sendResponse(res, 201, { product: mapProduct(product) }, 'Product created successfully');
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw ApiError.notFound('Product not found');
  }
  assertTenantOwnership(req, existing.businessId, 'Product');

  const {
    name,
    sku,
    barcode,
    categoryId,
    category,
    brand,
    unit,
    purchasePrice,
    sellingPrice,
    gstRate,
    stock,
    minimumStock,
    isActive,
  } = req.body;

  const scopeBusinessId = existing.businessId || req.user?.businessId || null;

  if (sku && sku.toUpperCase() !== existing.sku) {
    const existingSku = await prisma.product.findFirst({
      where: {
        sku: sku.toUpperCase(),
        ...(scopeBusinessId ? { businessId: scopeBusinessId } : {}),
      },
    });
    if (existingSku && existingSku.id !== id) {
      throw ApiError.conflict(`Product with SKU '${sku}' already exists`);
    }
  }

  const normalizedUpdateBarcode =
    barcode !== undefined && barcode !== null ? String(barcode).trim() : undefined;

  if (normalizedUpdateBarcode && normalizedUpdateBarcode !== existing.barcode) {
    const existingBarcode = await prisma.product.findFirst({
      where: {
        barcode: normalizedUpdateBarcode,
        ...(scopeBusinessId ? { businessId: scopeBusinessId } : {}),
      },
    });
    if (existingBarcode && existingBarcode.id !== id) {
      throw ApiError.conflict(`Product with barcode '${normalizedUpdateBarcode}' already exists in this business`);
    }
  }

  const resolvedCategoryId =
    categoryId !== undefined
      ? categoryId || null
      : category !== undefined
      ? category || null
      : undefined;

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(sku && { sku: sku.toUpperCase() }),
      ...(normalizedUpdateBarcode && { barcode: normalizedUpdateBarcode }),
      ...(resolvedCategoryId !== undefined && { categoryId: resolvedCategoryId }),
      ...(brand !== undefined && { brand }),
      ...(unit && { unit }),
      ...(purchasePrice !== undefined && { purchasePrice: Number(purchasePrice) }),
      ...(sellingPrice !== undefined && { sellingPrice: Number(sellingPrice) }),
      ...(gstRate !== undefined && { gstRate: Number(gstRate) }),
      ...(req.body.isTaxInclusive !== undefined && {
        isTaxInclusive: Boolean(req.body.isTaxInclusive || req.body.pricingMethod === 'INCLUSIVE'),
      }),
      ...(req.body.pricingMethod !== undefined && { pricingMethod: req.body.pricingMethod }),
      ...((req.body.hsnCode !== undefined || req.body.hsn !== undefined) && {
        hsnCode: req.body.hsnCode || req.body.hsn || null,
      }),
      ...(stock !== undefined && { stock: Number(stock) }),
      ...(minimumStock !== undefined && { minimumStock: Number(minimumStock) }),
      ...(isActive !== undefined && { isActive }),
    },
    include: { category: true },
  });

  try {
    const targetBusinessId = updated.businessId || req.user?.businessId || 'default';
    realtimeService.broadcastBusinessEvent(targetBusinessId, 'PRODUCT_UPDATED', {
      product: mapProduct(updated),
    }, { userId: req.user?.id, action: 'PRODUCT_UPDATED' });

    if (stock !== undefined && Number(stock) !== Number(existing.stock)) {
      const prevStock = Number(existing.stock || 0);
      const newStock = Number(stock);
      const delta = newStock - prevStock;

      await prisma.stockTransaction.create({
        data: {
          productId: updated.id,
          type: delta > 0 ? 'ADD' : 'REMOVE',
          quantity: delta,
          previousStock: prevStock,
          newStock,
          reason: 'Manual stock edit from product catalog',
        },
      });

      realtimeService.broadcastBusinessEvent(targetBusinessId, 'STOCK_ADJUSTED', {
        reason: 'Manual stock adjustment in product catalog',
        items: [{ productId: updated.id, quantity: delta }],
      }, { userId: req.user?.id, action: 'STOCK_ADJUSTED' });
    }
  } catch (_) {}

  return sendResponse(res, 200, { product: mapProduct(updated) }, 'Product updated successfully');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw ApiError.notFound('Product not found');
  }
  assertTenantOwnership(req, existing.businessId, 'Product');

  const hasSales = await prisma.saleItem.count({ where: { productId: id } });
  if (hasSales > 0) {
    const product = await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    try {
      const targetBusinessId = product.businessId || req.user?.businessId || 'default';
      realtimeService.broadcastBusinessEvent(targetBusinessId, 'PRODUCT_UPDATED', {
        product: mapProduct(product),
      }, { userId: req.user?.id, action: 'PRODUCT_DEACTIVATED' });
    } catch (_) {}
    return sendResponse(
      res,
      200,
      { product: mapProduct(product) },
      'Product has historical sales and has been marked as inactive'
    );
  }

  const deletedProduct = await prisma.product.delete({ where: { id } });
  try {
    const targetBusinessId = deletedProduct.businessId || req.user?.businessId || 'default';
    realtimeService.broadcastBusinessEvent(targetBusinessId, 'PRODUCT_UPDATED', {
      productId: id,
      deleted: true,
    }, { userId: req.user?.id, action: 'PRODUCT_DELETED' });
  } catch (_) {}
  return sendResponse(res, 200, {}, 'Product deleted successfully');
});

export const getProductBarcodeImage = asyncHandler(async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) {
    throw ApiError.notFound('Product not found');
  }
  assertTenantOwnership(req, product.businessId, 'Product');

  const barcode = product.barcode || generateBarcodeString();
  const pngBuffer = await generateBarcodeBuffer(barcode);
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Disposition', `inline; filename="barcode-${product.sku}.png"`);
  return res.send(pngBuffer);
});

export default {
  getProducts,
  getProductById,
  getProductByBarcode,
  getLowStockProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductBarcodeImage,
};
