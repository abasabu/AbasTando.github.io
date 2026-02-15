import crypto from 'crypto';
import { buildMortuaryCaseId, buildTagId } from '../utils/idGenerator.js';

const cases = [];
let seq = 1;

export function createCase(payload, actorId = 'system') {
  const now = new Date();
  const mortuaryCaseId = buildMortuaryCaseId(now, seq);
  const tagId = buildTagId(payload.gender, seq);

  if (cases.some((c) => c.mortuaryCaseId === mortuaryCaseId || c.tagId === tagId)) {
    throw new Error('ID collision detected. Retry sequence generation.');
  }

  const record = {
    id: crypto.randomUUID(),
    mortuaryCaseId,
    tagId,
    status: 'ADMITTED',
    ...payload,
    createdBy: actorId,
    createdAt: now.toISOString()
  };

  seq += 1;
  cases.push(record);
  return record;
}

export function listCases() {
  return cases;
}
