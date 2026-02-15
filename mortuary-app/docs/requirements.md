# Mortuary Management Application Requirements

## Project Context
- **Facility:** Hawa Memorial Saviour Hospital (HMSH).
- **Objective:** Build a lightweight, secure, offline-friendly Mortuary Management Application that runs on low-end devices and unreliable networks.
- **Primary users:** Mortuary clerks, attendants, billing officers, pathologists, supervisors, hospital admin, compliance auditors.

## Explicit Assumptions
1. HMSH has a local network and can host a small backend service with TLS termination.
2. Users authenticate with unique accounts (no shared credentials).
3. Digital signatures are captured as typed attestation + optional image/stylus hash; legal acceptance handled by hospital policy.
4. Storage locations use a hierarchical model: Room > Refrigerator > Rack > Slot.
5. Offline mode focuses on queued writes and local read cache for authorized modules; conflict resolution favors server timestamps and audit trails.

## Functional Requirements by Module

### 1) Admission / Intake
- Register deceased/remains with auto-generated:
  - `mortuary_case_id`: `HMSH/DDMMYY/0000`
  - `tag_id`: `GENDER/0000`
- Capture demographics, next-of-kin, referral source, cause/manner of death, police/coroner info, received condition checklist.
- Intake checklist requires at least one receiving officer and timestamp.
- Attach documents/photos with access controls.
- Trigger first chain-of-custody event: `INTAKE_RECEIVED`.

### 2) Storage & Location Tracking
- Assign/reassign body to exact slot location.
- Prevent double-booking active slot assignments.
- Require chain-of-custody event for every move with fields:
  - who, what, when, where(from/to), reason, approvals/signatures.
- Real-time occupancy board + offline cached board.
- Alerts for overdue storage duration and unapproved moves.

### 3) Release / Discharge
- Release workflow includes identity checks, required docs, outstanding bill verification, and dual authorization.
- Capture recipient details + relationship + ID proof metadata.
- Record final chain-of-custody event: `RELEASED`.
- Print/export release note and gate pass.

### 4) Accounting / Billing / Receipts
- Billing rules: admission fee, daily storage charge, embalming/service items, discounts, waivers.
- Auto-calculate bill from service events and stay duration.
- Payments support cash/mobile transfer/bank reference.
- Immutable receipts with receipt number and print log entry.
- All void/refund operations require elevated role + reason.

### 5) Reports / Dashboards
- Operational KPIs: occupancy, average length of stay, released today, pending claims, outstanding balances.
- Compliance KPIs: chain-of-custody completeness, unsigned transfers, audit anomalies.
- Export CSV/PDF with print/export logged.

### 6) Admin / Users / Roles
- RBAC with least privilege and explicit permissions per module action.
- Role templates: SuperAdmin, MortuaryManager, IntakeClerk, Attendant, BillingOfficer, ComplianceAuditor, ReadOnly.
- User lifecycle: activate/deactivate, password reset, MFA-ready.
- Permission changes must be versioned and audited.

### 7) Audit Logs (Cross-cutting)
- Must log create/update/delete, print/export, login/logout, role/permission changes.
- Log payload includes:
  - timestamp (UTC)
  - user ID + role
  - action and entity
  - before/after JSON snapshots
  - request metadata (IP, user-agent/device, request-id)
- Tamper-evidence strategy: append-only table + hash chaining.

## Non-Functional Requirements

### Security & Privacy
- TLS 1.2+ in transit.
- Password hashing via Argon2/bcrypt, account lockout, optional MFA.
- Field-level access controls for sensitive notes/identifiers.
- Input validation and output encoding across all endpoints.
- No hardcoded secrets; env-based configuration and secret manager compatible.
- Database backup encryption at rest.

### Performance & Device Constraints
- App shell under 300KB gzipped target for low-end devices.
- Initial load in <5s on 3G-equivalent network.
- Backend response target p95 <500ms for common queries.

### Offline & Reliability
- PWA offline app shell + local queue for writes.
- Retry with exponential backoff and idempotency keys.
- Graceful degraded mode with clear sync status.

### Compliance & Data Governance
- Data retention configurable by policy.
- Soft-delete business records; never hard-delete audit logs.
- Timezone normalization in UTC with local display.

## Acceptance Criteria (Critical)
1. Every case has valid `mortuary_case_id` and `tag_id`; uniqueness enforced at DB + API levels.
2. No transfer can occur without chain-of-custody event and required approvals.
3. Audit log entries generated for all sensitive actions including print/export.
4. RBAC denies unauthorized actions with traceable audit entries.
5. Core workflows operate in offline mode and auto-sync when online.
6. Security tests cover auth, validation, and access control for sensitive endpoints.
