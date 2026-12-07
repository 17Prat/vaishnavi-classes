-- =========================================================================
-- VAISHNAVI CLASSES — SAFE PRODUCTION MIGRATION & RLS SECURITY (v2)
-- Target: Supabase PostgreSQL
-- NON-DESTRUCTIVE: Preserves all existing institutes, users, students,
-- staff, fee structures, payments, receipts, and enquiries.
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Ensure missing operational tables exist
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT DEFAULT 'general' NOT NULL,
  is_read BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institute_settings (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT UNIQUE NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  signatory_name TEXT DEFAULT 'Director / Authorized Signatory',
  signatory_designation TEXT DEFAULT 'Director & Head of Institute',
  signature_image_path TEXT,
  signature_enabled BOOLEAN DEFAULT TRUE NOT NULL,
  signature_version INTEGER DEFAULT 1 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS upi_accounts (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  account_holder_name TEXT NOT NULL,
  upi_id TEXT NOT NULL,
  display_name TEXT,
  is_default BOOLEAN DEFAULT FALSE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Safely add missing columns to existing tables (non-destructive)
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS currency_symbol TEXT DEFAULT '₹';
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS receipt_prefix TEXT DEFAULT 'REC-2026-';
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS upi_id TEXT DEFAULT 'vaishnaviclasses@upi';

ALTER TABLE student_fees ADD COLUMN IF NOT EXISTS original_fee_amount NUMERIC(12, 2);
ALTER TABLE student_fees ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'none';
ALTER TABLE student_fees ADD COLUMN IF NOT EXISTS discount_value NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE student_fees ADD COLUMN IF NOT EXISTS discount_reason TEXT;

ALTER TABLE receipts ADD COLUMN IF NOT EXISTS original_amount NUMERIC(12, 2);
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS final_payable NUMERIC(12, 2);
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS balance_after NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS signatory_name TEXT;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS signatory_designation TEXT;
ALTER TABLE receipts ADD COLUMN IF NOT EXISTS signature_image_path TEXT;

-- 3. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_users_login_id ON users(login_id);
CREATE INDEX IF NOT EXISTS idx_student_profiles_user_id ON student_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_student_fees_student_id ON student_fees(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_receipts_number ON receipts(receipt_number);
CREATE INDEX IF NOT EXISTS idx_notifications_institute ON notifications(institute_id);
CREATE INDEX IF NOT EXISTS idx_upi_accounts_institute ON upi_accounts(institute_id);

-- 4. Safe Seed Defaults for new tables (skipped if already present)
INSERT INTO institute_settings (id, institute_id, signatory_name, signatory_designation, signature_enabled, signature_version)
SELECT 'sett-vaishnavi-01', id, 'Director / Authorized Signatory', 'Director & Head of Institute', TRUE, 1
FROM institutes
WHERE id = 'inst-vaishnavi-01'
ON CONFLICT (institute_id) DO NOTHING;

INSERT INTO upi_accounts (id, institute_id, account_holder_name, upi_id, display_name, is_default, is_active)
SELECT 'upi-vaishnavi-01', id, name, COALESCE(upi_vpa, 'vaishnaviclasses@upi'), 'Primary Institute UPI', TRUE, TRUE
FROM institutes
WHERE id = 'inst-vaishnavi-01'
ON CONFLICT (id) DO NOTHING;

INSERT INTO notifications (id, institute_id, title, message, notification_type, is_read)
SELECT 'notif-welcome-01', id, 'Welcome to Vaishnavi Classes Portal', 'Portal database and fee management services are active.', 'general', FALSE
FROM institutes
WHERE id = 'inst-vaishnavi-01'
ON CONFLICT (id) DO NOTHING;

-- 5. Enable Row Level Security (RLS) on ALL tables
-- Note: Server-side Next.js API routes use SUPABASE_SERVICE_ROLE_KEY which bypasses RLS safely.
-- Enabling RLS blocks direct unauthenticated public browser access via anon key.
ALTER TABLE institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE institute_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE upi_accounts ENABLE ROW LEVEL SECURITY;

-- Restrictive policies (explicit deny for anon/authenticated direct PostgREST access on sensitive tables;
-- server-side API routes execute via service_role key with full RBAC checks)
DROP POLICY IF EXISTS "service_role_full_access_institutes" ON institutes;
CREATE POLICY "service_role_full_access_institutes" ON institutes FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_users" ON users;
CREATE POLICY "service_role_full_access_users" ON users FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_staff_profiles" ON staff_profiles;
CREATE POLICY "service_role_full_access_staff_profiles" ON staff_profiles FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_staff_permissions" ON staff_permissions;
CREATE POLICY "service_role_full_access_staff_permissions" ON staff_permissions FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_student_profiles" ON student_profiles;
CREATE POLICY "service_role_full_access_student_profiles" ON student_profiles FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_academic_years" ON academic_years;
CREATE POLICY "service_role_full_access_academic_years" ON academic_years FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_courses" ON courses;
CREATE POLICY "service_role_full_access_courses" ON courses FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_classes" ON classes;
CREATE POLICY "service_role_full_access_classes" ON classes FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_batches" ON batches;
CREATE POLICY "service_role_full_access_batches" ON batches FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_enrollments" ON enrollments;
CREATE POLICY "service_role_full_access_enrollments" ON enrollments FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_fee_structures" ON fee_structures;
CREATE POLICY "service_role_full_access_fee_structures" ON fee_structures FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_student_fees" ON student_fees;
CREATE POLICY "service_role_full_access_student_fees" ON student_fees FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_installments" ON installments;
CREATE POLICY "service_role_full_access_installments" ON installments FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_payments" ON payments;
CREATE POLICY "service_role_full_access_payments" ON payments FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_receipts" ON receipts;
CREATE POLICY "service_role_full_access_receipts" ON receipts FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_reminders" ON reminders;
CREATE POLICY "service_role_full_access_reminders" ON reminders FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_enquiries" ON enquiries;
CREATE POLICY "service_role_full_access_enquiries" ON enquiries FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_notifications" ON notifications;
CREATE POLICY "service_role_full_access_notifications" ON notifications FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_institute_settings" ON institute_settings;
CREATE POLICY "service_role_full_access_institute_settings" ON institute_settings FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_full_access_upi_accounts" ON upi_accounts;
CREATE POLICY "service_role_full_access_upi_accounts" ON upi_accounts FOR ALL USING (auth.role() = 'service_role');
