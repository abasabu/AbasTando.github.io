import crypto from 'crypto';

const inMemoryAudit = [];

export function auditAction(action, entityName, getEntityId = () => null) {
  return (req, res, next) => {
    const oldJson = res.json.bind(res);
    res.json = (body) => {
      const before = req.auditBefore ?? null;
      const after = body?.data ?? body ?? null;
      const prevHash = inMemoryAudit.length ? inMemoryAudit[inMemoryAudit.length - 1].hash_curr : '';
      const payload = JSON.stringify({ action, entityName, before, after, time: new Date().toISOString() });
      const hashCurr = crypto.createHash('sha256').update(prevHash + payload).digest('hex');

      inMemoryAudit.push({
        timestamp_utc: new Date().toISOString(),
        actor_user_id: req.user?.sub ?? null,
        actor_roles: req.user?.roles ?? [],
        action,
        entity_name: entityName,
        entity_id: getEntityId(req, body),
        before_data: before,
        after_data: after,
        ip_address: req.ip,
        user_agent: req.headers['user-agent'],
        device_fingerprint: req.headers['x-device-fingerprint'] ?? null,
        hash_prev: prevHash,
        hash_curr: hashCurr
      });

      return oldJson(body);
    };

    return next();
  };
}

export function listAuditLogs(_req, res) {
  return res.json({ data: inMemoryAudit });
}
