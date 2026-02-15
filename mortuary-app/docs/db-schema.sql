-- PostgreSQL schema for HMSH Mortuary Management Application
-- Core conventions: UTC timestamps, soft-deletes, auditability

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(64) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(128) UNIQUE NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(64) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) UNIQUE,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_roles (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE mortuary_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mortuary_case_id VARCHAR(24) UNIQUE NOT NULL,
  tag_id VARCHAR(16) UNIQUE NOT NULL,
  gender VARCHAR(16) NOT NULL CHECK (gender IN ('MALE', 'FEMALE', 'UNKNOWN', 'OTHER')),
  decedent_name VARCHAR(160),
  date_of_birth DATE,
  date_of_death DATE,
  time_of_death TIME,
  cause_of_death TEXT,
  manner_of_death VARCHAR(64),
  referral_source VARCHAR(120),
  status VARCHAR(32) NOT NULL DEFAULT 'ADMITTED',
  next_of_kin_name VARCHAR(160),
  next_of_kin_phone VARCHAR(40),
  police_case_reference VARCHAR(120),
  admitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  released_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (mortuary_case_id ~ '^HMSH/[0-9]{6}/[0-9]{4}$'),
  CHECK (tag_id ~ '^(MALE|FEMALE|UNKNOWN|OTHER)/[0-9]{4}$')
);

CREATE TABLE storage_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room VARCHAR(50) NOT NULL,
  refrigerator VARCHAR(50) NOT NULL,
  rack VARCHAR(50) NOT NULL,
  slot VARCHAR(50) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (room, refrigerator, rack, slot)
);

CREATE TABLE storage_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES mortuary_cases(id),
  location_id UUID NOT NULL REFERENCES storage_locations(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unassigned_at TIMESTAMPTZ,
  assigned_by UUID NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL
);

CREATE UNIQUE INDEX uq_active_assignment_per_case
  ON storage_assignments(case_id)
  WHERE unassigned_at IS NULL;

CREATE UNIQUE INDEX uq_active_case_per_location
  ON storage_assignments(location_id)
  WHERE unassigned_at IS NULL;

CREATE TABLE chain_of_custody_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES mortuary_cases(id),
  event_type VARCHAR(48) NOT NULL,
  from_location_id UUID REFERENCES storage_locations(id),
  to_location_id UUID REFERENCES storage_locations(id),
  action_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reason TEXT NOT NULL,
  performed_by UUID NOT NULL REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  performer_signature_hash TEXT,
  approver_signature_hash TEXT,
  notes TEXT
);

CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES mortuary_cases(id),
  invoice_number VARCHAR(32) UNIQUE NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
  issued_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  service_code VARCHAR(40) NOT NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id),
  receipt_number VARCHAR(32) UNIQUE NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  method VARCHAR(24) NOT NULL,
  transaction_reference VARCHAR(120),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  received_by UUID NOT NULL REFERENCES users(id),
  is_void BOOLEAN NOT NULL DEFAULT FALSE,
  void_reason TEXT,
  voided_by UUID REFERENCES users(id),
  voided_at TIMESTAMPTZ
);

CREATE TABLE release_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID UNIQUE NOT NULL REFERENCES mortuary_cases(id),
  recipient_name VARCHAR(160) NOT NULL,
  recipient_relationship VARCHAR(80) NOT NULL,
  recipient_id_type VARCHAR(80),
  recipient_id_number VARCHAR(80),
  released_by UUID NOT NULL REFERENCES users(id),
  approved_by UUID NOT NULL REFERENCES users(id),
  released_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  remarks TEXT
);

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES mortuary_cases(id),
  document_type VARCHAR(80) NOT NULL,
  file_path TEXT NOT NULL,
  checksum_sha256 VARCHAR(64) NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sensitivity VARCHAR(24) NOT NULL DEFAULT 'STANDARD'
);

CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  timestamp_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  request_id VARCHAR(64) NOT NULL,
  actor_user_id UUID REFERENCES users(id),
  actor_roles TEXT,
  action VARCHAR(64) NOT NULL,
  entity_name VARCHAR(80) NOT NULL,
  entity_id VARCHAR(120),
  before_data JSONB,
  after_data JSONB,
  ip_address INET,
  user_agent TEXT,
  device_fingerprint VARCHAR(160),
  hash_prev TEXT,
  hash_curr TEXT NOT NULL
);

CREATE INDEX idx_audit_entity ON audit_logs(entity_name, entity_id);
CREATE INDEX idx_audit_actor ON audit_logs(actor_user_id, timestamp_utc DESC);

CREATE TABLE sync_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id VARCHAR(120) UNIQUE NOT NULL,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
);
