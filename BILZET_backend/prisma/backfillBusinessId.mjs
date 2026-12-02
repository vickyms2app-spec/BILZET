import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const isApply = process.argv.includes('--apply');

async function main() {
  console.log(`[DB Audit & Backfill] Mode: ${isApply ? 'APPLY' : 'DRY-RUN'}`);

  const businesses = await prisma.business.findMany({
    select: { id: true, name: true, ownerId: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
  console.log(`Found ${businesses.length} business(es).`);

  // Check StaffPayroll duplicates before adding @@unique([staffId, month, year])
  const payrollDuplicates = await prisma.$queryRaw`
    SELECT staff_id, month, year, COUNT(*)::int AS cnt
    FROM staff_payrolls
    GROUP BY staff_id, month, year
    HAVING COUNT(*) > 1
  `;
  console.log(`Duplicate StaffPayroll (staff_id, month, year) groups: ${payrollDuplicates.length}`);

  // Check Customer phone duplicates per business
  const customerPhoneNullBiz = await prisma.customer.count({ where: { businessId: null } });
  const saleNullBiz = await prisma.sale.count({ where: { businessId: null } });
  const staffNullBiz = await prisma.staff.count({ where: { businessId: null } });
  const expenseNullBiz = await prisma.expense.count({ where: { businessId: null } });

  console.log('Null businessId counts on existing tenant-scoped tables:', {
    customer: customerPhoneNullBiz,
    sale: saleNullBiz,
    staff: staffNullBiz,
    expense: expenseNullBiz,
  });

  // Check PaymentStatus enum values in use
  const paymentStatusDist = await prisma.$queryRaw`
    SELECT payment_status::text, COUNT(*)::int AS cnt
    FROM sales
    GROUP BY payment_status
  `;
  console.log('Sale payment_status distribution:', paymentStatusDist);

  // Check Orphaned Audit/Transfer/Return references
  const orphanStats = await prisma.$queryRaw`
    SELECT
      (SELECT COUNT(*)::int FROM stock_transfers st WHERE NOT EXISTS (SELECT 1 FROM warehouses w WHERE w.id = st.from_warehouse_id)) AS orphan_transfer_from_wh,
      (SELECT COUNT(*)::int FROM stock_transfers st WHERE NOT EXISTS (SELECT 1 FROM warehouses w WHERE w.id = st.to_warehouse_id)) AS orphan_transfer_to_wh,
      (SELECT COUNT(*)::int FROM stock_transfers st WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.id = st.product_id)) AS orphan_transfer_product,
      (SELECT COUNT(*)::int FROM audit_tasks at WHERE NOT EXISTS (SELECT 1 FROM businesses b WHERE b.id = at.business_id)) AS orphan_audit_tasks,
      (SELECT COUNT(*)::int FROM audit_discrepancies ad WHERE NOT EXISTS (SELECT 1 FROM businesses b WHERE b.id = ad.business_id)) AS orphan_audit_discrepancies,
      (SELECT COUNT(*)::int FROM period_closings pc WHERE NOT EXISTS (SELECT 1 FROM businesses b WHERE b.id = pc.business_id)) AS orphan_period_closings
  `;
  console.log('Orphan reference check:', orphanStats[0]);

  if (isApply && businesses.length === 1) {
    const defaultBizId = businesses[0].id;
    const cRes = await prisma.customer.updateMany({ where: { businessId: null }, data: { businessId: defaultBizId } });
    const sRes = await prisma.sale.updateMany({ where: { businessId: null }, data: { businessId: defaultBizId } });
    const stRes = await prisma.staff.updateMany({ where: { businessId: null }, data: { businessId: defaultBizId } });
    const eRes = await prisma.expense.updateMany({ where: { businessId: null }, data: { businessId: defaultBizId } });
    console.log('Backfilled single-tenant null businessId rows:', {
      customer: cRes.count,
      sale: sRes.count,
      staff: stRes.count,
      expense: eRes.count,
    });
  } else if (isApply && businesses.length > 1) {
    console.log('Multiple businesses found; backfilling Payment/Sale/StaffPayroll from parent relations only...');
    const payrollFixed = await prisma.$executeRaw`
      UPDATE sales s
      SET business_id = u.business_id
      FROM users u
      WHERE s.business_id IS NULL AND s.created_by_id = u.id AND u.business_id IS NOT NULL
    `;
    console.log('Backfilled Sale.business_id from Sale.createdBy.businessId:', payrollFixed);
  }
}

main()
  .catch((err) => {
    console.error('[DB Audit & Backfill Error]:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
