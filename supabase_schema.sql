-- Vaishnavi Classes - Complete Supabase PostgreSQL Schema & Seed Data
-- Run this in Supabase Dashboard -> SQL Editor -> New Query -> Run

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Institutes
CREATE TABLE IF NOT EXISTS institutes (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  upi_vpa TEXT DEFAULT 'vaishnaviclasses@upi',
  whatsapp_number TEXT DEFAULT '919664257346',
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  login_id TEXT UNIQUE NOT NULL,
  hashed_password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff', 'student')),
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  must_change_password BOOLEAN DEFAULT FALSE NOT NULL,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Staff Profiles & Permissions
CREATE TABLE IF NOT EXISTS staff_profiles (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  staff_id TEXT UNIQUE NOT NULL,
  designation TEXT DEFAULT 'Accountant / Staff' NOT NULL,
  qualification TEXT,
  joining_date DATE DEFAULT CURRENT_DATE NOT NULL,
  status TEXT DEFAULT 'active' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff_permissions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  staff_profile_id TEXT UNIQUE NOT NULL REFERENCES staff_profiles(id) ON DELETE CASCADE,
  can_collect_fees BOOLEAN DEFAULT TRUE NOT NULL,
  can_verify_upi BOOLEAN DEFAULT TRUE NOT NULL,
  can_send_reminders BOOLEAN DEFAULT TRUE NOT NULL,
  can_view_reports BOOLEAN DEFAULT TRUE NOT NULL,
  can_manage_students BOOLEAN DEFAULT FALSE NOT NULL
);

-- 4. Student Profiles
CREATE TABLE IF NOT EXISTS student_profiles (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  student_id TEXT UNIQUE NOT NULL,
  dob DATE,
  gender TEXT,
  guardian_name TEXT,
  guardian_phone TEXT,
  guardian_relation TEXT DEFAULT 'Parent',
  address TEXT,
  admission_date DATE DEFAULT CURRENT_DATE NOT NULL,
  status TEXT DEFAULT 'active' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Academic Structure
CREATE TABLE IF NOT EXISTS academic_years (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  duration_months INTEGER DEFAULT 12 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS batches (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  academic_year_id TEXT REFERENCES academic_years(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  subject TEXT,
  start_date DATE,
  end_date DATE,
  start_time TEXT,
  end_time TEXT,
  batch_days TEXT,
  max_capacity INTEGER DEFAULT 60 NOT NULL,
  assigned_staff_name TEXT,
  description TEXT,
  status TEXT DEFAULT 'active' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  roll_number TEXT,
  enrollment_date DATE DEFAULT CURRENT_DATE NOT NULL,
  status TEXT DEFAULT 'active' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Fees & Installments
CREATE TABLE IF NOT EXISTS fee_structures (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  frequency TEXT DEFAULT 'quarterly' NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_fees (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  fee_structure_id TEXT REFERENCES fee_structures(id) ON DELETE SET NULL,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  final_payable NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'pending' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS installments (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  student_fee_id TEXT NOT NULL REFERENCES student_fees(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  paid_amount NUMERIC(12, 2) DEFAULT 0 NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'pending' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Payments & Receipts
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  student_fee_id TEXT REFERENCES student_fees(id) ON DELETE SET NULL,
  installment_id TEXT REFERENCES installments(id) ON DELETE SET NULL,
  collected_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  amount NUMERIC(12, 2) NOT NULL,
  payment_method TEXT NOT NULL,
  utr_number TEXT,
  status TEXT DEFAULT 'completed' NOT NULL,
  notes TEXT,
  payment_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  payment_id TEXT UNIQUE NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  receipt_number TEXT UNIQUE NOT NULL,
  student_name TEXT NOT NULL,
  student_login_id TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  payment_method TEXT NOT NULL,
  qr_code_data TEXT NOT NULL,
  pdf_filename TEXT,
  generated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 8. Reminders & Enquiries
CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  sent_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  template_type TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  message_text TEXT NOT NULL,
  whatsapp_url TEXT,
  status TEXT DEFAULT 'generated' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  institute_id TEXT NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  course_interested TEXT,
  status TEXT DEFAULT 'new' NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Seed Initial Data
INSERT INTO institutes (id, name, code, phone, email, upi_vpa, whatsapp_number)
VALUES (
  'inst-vaishnavi-01',
  'Vaishnavi Classes',
  'VC1996',
  '+91 9664257346',
  'admin@vaishnaviclasses.com',
  'vaishnaviclasses@upi',
  '919664257346'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, institute_id, login_id, hashed_password, role, full_name, email, phone)
VALUES
  ('adm-vaishnavi-master-01', 'inst-vaishnavi-01', 'ADM0001', 'admin123', 'admin', 'Admin (Vaishnavi Classes)', 'admin@vaishnaviclasses.com', '+91 9664257346'),
  ('stf-vaishnavi-01', 'inst-vaishnavi-01', 'STF0001', 'staff123', 'staff', 'Rahul Sharma (Cashier)', 'staff@vaishnaviclasses.com', '+91 9876543210'),
  ('stu-vaishnavi-01', 'inst-vaishnavi-01', 'STU0001', 'student123', 'student', 'Aarav Patel', 'aarav@example.com', '+91 9123456780')
ON CONFLICT (login_id) DO NOTHING;

INSERT INTO staff_profiles (id, user_id, institute_id, staff_id, designation)
VALUES ('stf-prof-01', 'stf-vaishnavi-01', 'inst-vaishnavi-01', 'STF0001', 'Senior Cashier')
ON CONFLICT (staff_id) DO NOTHING;

INSERT INTO staff_permissions (id, staff_profile_id, can_collect_fees, can_verify_upi, can_send_reminders, can_view_reports, can_manage_students)
VALUES ('stf-perm-01', 'stf-prof-01', TRUE, TRUE, TRUE, TRUE, TRUE)
ON CONFLICT (staff_profile_id) DO NOTHING;

INSERT INTO student_profiles (id, user_id, institute_id, student_id, guardian_name, guardian_phone)
VALUES ('stu-prof-01', 'stu-vaishnavi-01', 'inst-vaishnavi-01', 'STU0001', 'Rajesh Patel', '+91 9123456789')
ON CONFLICT (student_id) DO NOTHING;

