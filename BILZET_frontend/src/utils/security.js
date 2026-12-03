// BILZET Enterprise Security & Data Masking Utility

export const ADMIN_EMAILS = [
  "vickyms2app@gmail.com",
  "vicky@bilzet.com",
  "admin@bilzet.com",
  "karthik@bilzet.com",
  "m.karthikeyan5225@gmail.com",
];

export function isAdminEmail(email) {
  if (!email) return false;
  const em = String(email).toLowerCase().trim();
  const envAdmins = (typeof import.meta !== "undefined" && import.meta.env?.VITE_ADMIN_EMAILS || "")
    .toLowerCase()
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  return (
    ADMIN_EMAILS.includes(em) ||
    envAdmins.includes(em)
  );
}

export function isSuperAdminUser(user) {
  if (!user) return false;
  const platformRole = String(user.platformRole || "").toUpperCase();
  const role = String(user.role || "").toUpperCase();
  return (
    platformRole === "SUPER_ADMIN" ||
    role === "SUPER_ADMIN" ||
    role === "SUPERADMIN" ||
    Boolean(user.isSuperAdmin)
  );
}

export function isAdminUser(user) {
  if (!user) return false;
  const role = String(user.role || "").toUpperCase();
  return (
    user.isOwner === true ||
    role === "ADMIN" ||
    role === "OWNER" ||
    role === "SUPER_ADMIN" ||
    role === "SUPERADMIN" ||
    isSuperAdminUser(user)
  );
}

/**
 * Mask Bank Account Number
 * Example: 50200012345678 -> •••• •••• •••• 5678
 */
export function maskAccountNumber(acc, isRevealed = false) {
  if (!acc) return "•••• •••• •••• ••••";
  if (isRevealed) return String(acc);
  const clean = String(acc).trim();
  const last4 = clean.slice(-4);
  return `•••• •••• •••• ${last4 || "••••"}`;
}

/**
 * Mask Bank IFSC Code
 * Example: HDFC0001234 -> ••••••••234
 */
export function maskIFSC(ifsc, isRevealed = false) {
  if (!ifsc) return "•••••••••••";
  if (isRevealed) return String(ifsc);
  const clean = String(ifsc).trim();
  const last3 = clean.slice(-3);
  return `••••••••${last3 || "•••"}`;
}

/**
 * Mask UPI ID
 * Example: bilzet@hdfcbank -> ••••••@hdfcbank
 */
export function maskUPI(upi, isRevealed = false) {
  if (!upi) return "••••••@bank";
  if (isRevealed) return String(upi);
  const parts = String(upi).split("@");
  if (parts.length < 2) return "••••••••";
  return `••••••@${parts[1]}`;
}

/**
 * Mask Salary Amount
 * Example: 45000 -> ₹••••••
 */
export function maskSalary(salary, isRevealed = false, suffix = "/mo") {
  if (isRevealed) {
    return `₹${Number(salary || 0).toLocaleString("en-IN")}${suffix}`;
  }
  return `₹••••••`;
}

/**
 * Mask Generic Currency
 */
export function maskCurrency(amount, isRevealed = false) {
  if (isRevealed) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  }
  return `₹••••••`;
}

/**
 * Mask Phone Number
 * Example: 9876543210 -> ••••••3210
 */
export function maskPhone(phone, isRevealed = false) {
  if (!phone) return "—";
  if (isRevealed) return String(phone);
  const clean = String(phone).trim();
  return `••••••${clean.slice(-4)}`;
}

/**
 * Mask API keys or sensitive secrets
 */
export function maskSecret(secret, isRevealed = false) {
  if (!secret) return "—";
  if (isRevealed) return String(secret);
  const clean = String(secret);
  return `${clean.slice(0, 7)}••••••••••••••••${clean.slice(-4)}`;
}
