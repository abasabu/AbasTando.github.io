import { Router } from 'express';
import { requirePermission } from '../middleware/rbac.js';
import { auditAction } from '../middleware/audit.js';

const router = Router();

router.put(
  '/roles/:roleId/permissions',
  requirePermission('roles.manage'),
  auditAction('UPDATE_ROLE_PERMISSIONS', 'role_permissions', (req) => req.params.roleId),
  (req, res) => {
    return res.json({ data: { roleId: req.params.roleId, permissions: req.body.permissions ?? [] } });
  }
);

export default router;
