import { ApiError } from '../utils/ApiError.mjs';

/**
 * Middleware that strictly permits only database-verified SUPER_ADMIN users.
 * Never grants access based on request email alone.
 */
export const superAdminMiddleware = (req, res, next) => {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required.');
  }

  const isSuperAdminRole = req.user.role === 'SUPER_ADMIN' || Boolean(req.user.isSuperAdmin);

  if (!isSuperAdminRole) {
    throw ApiError.forbidden(
      'Access Denied: Only application super admins can access this control panel.'
    );
  }

  next();
};

export default superAdminMiddleware;
