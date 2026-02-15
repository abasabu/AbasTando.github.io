import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRouter from './routes/auth.js';
import caseRouter from './routes/cases.js';
import custodyRouter from './routes/custody.js';
import adminRouter from './routes/admin.js';
import { requireAuth } from './middleware/auth.js';
import { listAuditLogs } from './middleware/audit.js';
import { requirePermission } from './middleware/rbac.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('combined'));

app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/cases', requireAuth, caseRouter);
app.use('/api/v1/chain-events', requireAuth, custodyRouter);
app.use('/api/v1/admin', requireAuth, adminRouter);
app.get('/api/v1/audit-logs', requireAuth, requirePermission('audits.read'), listAuditLogs);

app.use((err, _req, res, _next) => {
  return res.status(500).json({ error: 'Unexpected error', detail: err.message });
});

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`HMSH Mortuary API listening on :${env.port}`);
});
