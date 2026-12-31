import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, "../src");

const layoutSrc = fs.readFileSync(path.join(srcDir, "components/layout/Layout.jsx"), "utf8");
const routesSrc = fs.readFileSync(path.join(srcDir, "routes/AppRoutes.jsx"), "utf8");
const plansSrc = fs.readFileSync(path.join(srcDir, "pages/Plans.jsx"), "utf8");

test("Layout.jsx removes disallowed sidebar items from regular navSections", () => {
  const startIdx = layoutSrc.indexOf("const navSections = [");
  const endIdx = layoutSrc.indexOf("export default function Layout");
  assert.ok(startIdx !== -1 && endIdx !== -1 && endIdx > startIdx);
  const navBlock = layoutSrc.slice(startIdx, endIdx);

  const removedLabels = [
    "Business Ecosystem",
    "Attendance",
    "Staff Management",
    "Payroll",
    "Warehouse",
    "Godown",
    "Stock Movements",
    "Debit Notes",
    "Suppliers",
  ];

  for (const label of removedLabels) {
    assert.equal(
      navBlock.includes(`"${label}"`) || navBlock.includes(`'${label}'`),
      false,
      `Expected removed sidebar item "${label}" not to be present in navSections`
    );
  }
});

test("Layout.jsx includes required regular sidebar sections and Super Admin TEAM & MANAGEMENT", () => {
  assert.ok(layoutSrc.includes('title: "OVERVIEW"'));
  assert.ok(layoutSrc.includes('title: "SALES"'));
  assert.ok(layoutSrc.includes('title: "PURCHASE"'));
  assert.ok(layoutSrc.includes('title: "INVENTORY"'));
  assert.ok(layoutSrc.includes('title: "FINANCE"'));
  assert.ok(layoutSrc.includes('title: "SUBSCRIPTION & PLANS"'));
  assert.ok(layoutSrc.includes('title: "SETTINGS"'));
  assert.ok(layoutSrc.includes('title: "TEAM & MANAGEMENT"'));
  assert.ok(layoutSrc.includes("superAdminOnly: true"));
  assert.ok(layoutSrc.includes("Available Subscription Plans"));
  assert.ok(layoutSrc.includes("Plan Comparison"));
  assert.ok(layoutSrc.includes("Upgrade / Subscribe"));
});

test("AppRoutes.jsx restricts /dealer-connect and /ca-connect to SuperAdminRoute", () => {
  const dealerMatch = routesSrc.match(/path="\/dealer-connect"[\s\S]*?\/>/);
  const caMatch = routesSrc.match(/path="\/ca-connect"[\s\S]*?\/>/);

  assert.ok(dealerMatch, "/dealer-connect route must exist");
  assert.ok(caMatch, "/ca-connect route must exist");
  assert.ok(dealerMatch[0].includes("SuperAdminRoute"), "/dealer-connect must use SuperAdminRoute");
  assert.ok(caMatch[0].includes("SuperAdminRoute"), "/ca-connect must use SuperAdminRoute");
  assert.ok(dealerMatch[0].includes('roles={["SUPER_ADMIN"]}'), "/dealer-connect must require SUPER_ADMIN");
  assert.ok(caMatch[0].includes('roles={["SUPER_ADMIN"]}'), "/ca-connect must require SUPER_ADMIN");
});

test("Plans.jsx renders SuperAdminSubscriptionDashboard for Super Admin and plan view for regular users", () => {
  assert.ok(plansSrc.includes("SuperAdminSubscriptionDashboard"));
  assert.ok(plansSrc.includes("isSuperAdminUser(authUser)"));
  assert.ok(plansSrc.includes('id="available-plans"'));
  assert.ok(plansSrc.includes('id="plan-comparison"'));
});
