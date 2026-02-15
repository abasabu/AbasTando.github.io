import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { requirePermission } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { auditAction } from '../middleware/audit.js';

const router = Router();
const events = [];

const chainEventSchema = z.object({
  caseId: z.string().uuid(),
  eventType: z.string().min(3),
  reason: z.string().min(3),
  fromLocation: z.string().optional(),
  toLocation: z.string().optional(),
  approvedBy: z.string().uuid().optional(),
  performerSignatureHash: z.string().min(8),
  approverSignatureHash: z.string().min(8).optional()
});

router.post(
  '/',
  requirePermission('custody.create'),
  validate(chainEventSchema),
  auditAction('CREATE', 'chain_of_custody_events', (_req, body) => body.data.id),
  (req, res) => {
    const event = {
      id: crypto.randomUUID(),
      ...req.validatedBody,
      performedBy: req.user.sub,
      actionAt: new Date().toISOString()
    };
    events.push(event);
    return res.status(201).json({ data: event });
  }
);

export default router;
