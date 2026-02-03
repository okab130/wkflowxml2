-- スキーマ作成
CREATE SCHEMA IF NOT EXISTS wkflowxml2;

-- usersテーブル（拡張版）
CREATE TABLE IF NOT EXISTS wkflowxml2.users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('admin', 'internal', 'partner')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  role VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- partnersテーブル
CREATE TABLE IF NOT EXISTS wkflowxml2.partners (
  id SERIAL PRIMARY KEY,
  partner_code VARCHAR(5) UNIQUE NOT NULL CHECK (partner_code ~ '^[0-9]{5}$'),
  partner_name VARCHAR(200) NOT NULL,
  address TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by INTEGER REFERENCES wkflowxml2.users(id),
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- partner_usersテーブル（取引先担当者）
CREATE TABLE IF NOT EXISTS wkflowxml2.partner_users (
  id SERIAL PRIMARY KEY,
  partner_id INTEGER NOT NULL REFERENCES wkflowxml2.partners(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES wkflowxml2.users(id) ON DELETE CASCADE,
  contact_name VARCHAR(100) NOT NULL,
  contact_email VARCHAR(100) NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(partner_id, user_id),
  UNIQUE(contact_email)
);

-- workflowsテーブル
CREATE TABLE IF NOT EXISTS wkflowxml2.workflows (
  id SERIAL PRIMARY KEY,
  workflow_name VARCHAR(100) NOT NULL,
  description TEXT,
  workflow_definition JSONB NOT NULL,
  form_definition_id VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_by INTEGER REFERENCES wkflowxml2.users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- form_definitionsテーブル
CREATE TABLE IF NOT EXISTS wkflowxml2.form_definitions (
  id SERIAL PRIMARY KEY,
  form_id VARCHAR(100) UNIQUE NOT NULL,
  form_name VARCHAR(100) NOT NULL,
  description TEXT,
  form_definition JSONB NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_by INTEGER REFERENCES wkflowxml2.users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- applicationsテーブル
CREATE TABLE IF NOT EXISTS wkflowxml2.applications (
  id SERIAL PRIMARY KEY,
  workflow_id INTEGER NOT NULL REFERENCES wkflowxml2.workflows(id),
  applicant_id INTEGER NOT NULL REFERENCES wkflowxml2.users(id),
  form_data JSONB NOT NULL,
  current_step VARCHAR(100),
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- approval_historyテーブル
CREATE TABLE IF NOT EXISTS wkflowxml2.approval_history (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES wkflowxml2.applications(id),
  approver_id INTEGER NOT NULL REFERENCES wkflowxml2.users(id),
  step_name VARCHAR(100) NOT NULL,
  action VARCHAR(50) NOT NULL,
  comments TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 外部キー制約を追加
ALTER TABLE wkflowxml2.workflows 
DROP CONSTRAINT IF EXISTS workflows_form_definition_id_fkey;

ALTER TABLE wkflowxml2.workflows
ADD CONSTRAINT workflows_form_definition_id_fkey 
FOREIGN KEY (form_definition_id) REFERENCES wkflowxml2.form_definitions(form_id);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_users_email ON wkflowxml2.users(email);
CREATE INDEX IF NOT EXISTS idx_users_user_type ON wkflowxml2.users(user_type);
CREATE INDEX IF NOT EXISTS idx_partners_status ON wkflowxml2.partners(status);
CREATE INDEX IF NOT EXISTS idx_applications_status ON wkflowxml2.applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_applicant ON wkflowxml2.applications(applicant_id);
