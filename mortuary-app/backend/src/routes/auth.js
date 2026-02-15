import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(8)
});

router.post('/login', validate(loginSchema), (req, res) => {
  const token = jwt.sign(
    {
      sub: 'demo-user-id',
      username: req.validatedBody.username,
      roles: ['MortuaryManager'],
      permissions: [
        'cases.create',
        'cases.read',
        'custody.create',
        'roles.manage',
        'audits.read'
      ]
    },
    env.jwtSecret,
    { expiresIn: '8h' }
  );

  return res.json({ data: { token, tokenType: 'Bearer' } });
});

export default router;
