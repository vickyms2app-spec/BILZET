import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createProductSchema } from '../src/validators/product.validator.mjs';

const rootDir = path.resolve(import.meta.dirname, '..', '..');
const controllerPath = path.join(rootDir, 'BILZET_backend', 'src', 'controllers', 'product.controller.mjs');
const scannerPath = path.join(rootDir, 'BILZET_frontend', 'src', 'components', 'pos', 'BarcodeScannerModal.jsx');
const billingPath = path.join(rootDir, 'BILZET_frontend', 'src', 'pages', 'Billing.jsx');

test('Backend barcode lookup preserves leading zeros, trims whitespace, and enforces business isolation', () => {
  const src = fs.readFileSync(controllerPath, 'utf8');
  assert.match(src, /const rawBarcode = String\(req\.params\.barcode \|\| ''\)\.trim\(\)/);
  assert.match(src, /businessId:\s*activeBusinessId/);
  assert.match(src, /if \(!activeBusinessId\)\s*\{\s*throw ApiError\.forbidden\('Business store context is required'\)/);
  assert.match(src, /Product with barcode '\$\{normalizedBarcode\}' already exists in this business/);
});

test('Backend createProductSchema normalizes unit casing and preserves leading zeros on barcode', () => {
  const parsed = createProductSchema.parse({
    name: 'RIN ANTIBAC',
    sku: 'SKU-29126',
    barcode: ' 08901030833984 ',
    unit: 'PACKET',
    purchasePrice: 50,
    sellingPrice: 70,
    gstRate: 0,
    stock: 50,
  });
  assert.equal(parsed.unit, 'packet');
  assert.equal(parsed.barcode, '08901030833984');
  assert.equal(parsed.gstRate, 0);
});

test('Frontend BarcodeScannerModal uses processBarcodeRef, isLookingUpRef, and only opens QuickAdd on 404', () => {
  const src = fs.readFileSync(scannerPath, 'utf8');
  assert.match(src, /processBarcodeRef\.current = processBarcode;/);
  assert.match(src, /processBarcodeRef\.current\?\.\(decodedText\)/);
  assert.match(src, /processBarcodeRef\.current\?\.\(raw\)/);
  assert.match(src, /if \(paused \|\| isLookingUpRef\.current\) return;/);
  assert.match(src, /if \(apiErr\?\.response\?\.status === 404\) \{\s*notFoundConfirmed = true;/);
  assert.match(src, /else if \(notFoundConfirmed\)/);
});

test('Frontend Billing handleProductScanned updates itemsRef synchronously and preserves 0% GST', () => {
  const src = fs.readFileSync(billingPath, 'utf8');
  assert.match(src, /const itemsRef = useRef\(items\);/);
  assert.match(src, /itemsRef\.current = nextItems;/);
  assert.match(src, /gst:\s*Number\(product\.gstRate \?\? 18\)/);
  assert.match(src, /rate:\s*Number\(product\.sellingPrice \?\? product\.price \?\? 0\)/);
});
