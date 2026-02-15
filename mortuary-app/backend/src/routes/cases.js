import { Router } from 'express';
import { z } from 'zod';
import { requirePermission } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { auditAction } from '../middleware/audit.js';
import { createCase, listCases } from '../services/caseService.js';

const router = Router();

const caseCreateSchema = z.object({
  gender: z.enum(['MALE', 'FEMALE', 'UNKNOWN', 'OTHER']),
  decedentName: z.string().min(2).max(160).optional(),
  admittedAt: z.string().datetime().optional(),
  nextOfKinName: z.string().max(160).optional(),
  nextOfKinPhone: z.string().max(40).optional(),
  causeOfDeath: z.string().max(500).optional()
});

router.post(
  '/',
  requirePermission('cases.create'),
  validate(caseCreateSchema),
  auditAction('CREATE', 'mortuary_cases', (_req, body) => body.data.id),
  (req, res) => {
    const record = createCase(req.validatedBody, req.user.sub);
    return res.status(201).json({ data: record });
  }
);

router.get('/', requirePermission('cases.read'), (req, res) => {
  return res.json({ data: listCases(), meta: { count: listCases().length } });
});

export default router;
