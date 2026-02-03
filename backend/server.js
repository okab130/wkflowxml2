import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import pool from './db.js';
import { authenticateToken, requireRole, generateToken } from './auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const SCHEMA = process.env.DB_SCHEMA || 'wkflowxml2';

app.use(cors());
app.use(express.json());

// 認証API
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // ユーザー検索
    const result = await pool.query(
      `SELECT * FROM ${SCHEMA}.users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // ステータスチェック
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Account is not active' });
    }

    // パスワード検証
    if (!user.password_hash) {
      return res.status(401).json({ error: 'Password not set' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // トークン生成
    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        user_type: user.user_type,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/auth/register-partner', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { partner_code, partner_name, address, contacts } = req.body;

    // バリデーション
    if (!partner_code || !/^[0-9]{5}$/.test(partner_code)) {
      return res.status(400).json({ error: 'Partner code must be 5 digits' });
    }

    if (!contacts || contacts.length < 1 || contacts.length > 3) {
      return res.status(400).json({ error: 'Must have 1-3 contacts' });
    }

    // 取引先コード重複チェック
    const codeCheck = await client.query(
      `SELECT id FROM ${SCHEMA}.partners WHERE partner_code = $1`,
      [partner_code]
    );
    if (codeCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Partner code already exists' });
    }

    // メールアドレス重複チェック
    const emails = contacts.map((c) => c.email);
    const uniqueEmails = new Set(emails);
    if (uniqueEmails.size !== emails.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Contact emails must be unique' });
    }

    const emailCheck = await client.query(
      `SELECT email FROM ${SCHEMA}.users WHERE email = ANY($1)`,
      [emails]
    );
    if (emailCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Email already registered' });
    }

    // 取引先作成
    const partnerResult = await client.query(
      `INSERT INTO ${SCHEMA}.partners (partner_code, partner_name, address, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [partner_code, partner_name, address]
    );
    const partner = partnerResult.rows[0];

    // 担当者作成
    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];
      const passwordHash = await bcrypt.hash(contact.password, 10);

      // ユーザー作成
      const userResult = await client.query(
        `INSERT INTO ${SCHEMA}.users (username, full_name, email, password_hash, user_type, status)
         VALUES ($1, $2, $3, $4, 'partner', 'pending')
         RETURNING *`,
        [
          `${partner_code}_${i + 1}`,
          contact.name,
          contact.email,
          passwordHash,
        ]
      );

      // partner_users作成
      await client.query(
        `INSERT INTO ${SCHEMA}.partner_users (partner_id, user_id, contact_name, contact_email, is_primary)
         VALUES ($1, $2, $3, $4, $5)`,
        [partner.id, userResult.rows[0].id, contact.name, contact.email, i === 0]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Partner registration submitted. Awaiting admin approval.',
      partner_id: partner.id,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Partner registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  } finally {
    client.release();
  }
});

// ユーザー関連API
app.get('/api/users', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, username, full_name, email, user_type, role, department, status, created_at 
      FROM ${SCHEMA}.users 
      ORDER BY id
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/users', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { username, full_name, email, password, user_type, role, department } = req.body;
    
    const passwordHash = await bcrypt.hash(password, 10);
    
    const result = await pool.query(`
      INSERT INTO ${SCHEMA}.users (username, full_name, email, password_hash, user_type, role, department, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
      RETURNING id, username, full_name, email, user_type, role, department, status
    `, [username, full_name, email, passwordHash, user_type || 'internal', role, department]);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.put('/api/users/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, password, role, department } = req.body;
    
    // 権限チェック：管理者または本人のみ
    if (req.user.user_type !== 'admin' && req.user.id !== parseInt(id)) {
      return res.status(403).json({ error: 'Permission denied' });
    }
    
    let query = `UPDATE ${SCHEMA}.users SET full_name = $1, email = $2`;
    const params = [full_name, email];
    let paramIndex = 3;
    
    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      query += `, password_hash = $${paramIndex}`;
      params.push(passwordHash);
      paramIndex++;
    }
    
    // 管理者のみロールと部署を変更可能
    if (req.user.user_type === 'admin') {
      if (role !== undefined) {
        query += `, role = $${paramIndex}`;
        params.push(role);
        paramIndex++;
      }
      if (department !== undefined) {
        query += `, department = $${paramIndex}`;
        params.push(department);
        paramIndex++;
      }
    }
    
    query += ` WHERE id = $${paramIndex} RETURNING id, username, full_name, email, user_type, role, department, status`;
    params.push(id);
    
    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// 取引先管理API
app.get('/api/partners', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, 
        COUNT(pu.id) as contact_count,
        u.full_name as approved_by_name
      FROM ${SCHEMA}.partners p
      LEFT JOIN ${SCHEMA}.partner_users pu ON p.id = pu.partner_id
      LEFT JOIN ${SCHEMA}.users u ON p.approved_by = u.id
      GROUP BY p.id, u.full_name
      ORDER BY p.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching partners:', error);
    res.status(500).json({ error: 'Failed to fetch partners' });
  }
});

app.get('/api/partners/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    
    const partnerResult = await pool.query(`
      SELECT p.*, u.full_name as approved_by_name
      FROM ${SCHEMA}.partners p
      LEFT JOIN ${SCHEMA}.users u ON p.approved_by = u.id
      WHERE p.id = $1
    `, [id]);
    
    if (partnerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Partner not found' });
    }
    
    const contactsResult = await pool.query(`
      SELECT pu.*, u.email, u.status
      FROM ${SCHEMA}.partner_users pu
      JOIN ${SCHEMA}.users u ON pu.user_id = u.id
      WHERE pu.partner_id = $1
      ORDER BY pu.is_primary DESC, pu.id
    `, [id]);
    
    res.json({
      ...partnerResult.rows[0],
      contacts: contactsResult.rows,
    });
  } catch (error) {
    console.error('Error fetching partner:', error);
    res.status(500).json({ error: 'Failed to fetch partner' });
  }
});

app.put('/api/partners/:id/approve', authenticateToken, requireRole('admin'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const { approved } = req.body;
    const newStatus = approved ? 'approved' : 'rejected';
    
    // 取引先ステータス更新
    await client.query(`
      UPDATE ${SCHEMA}.partners 
      SET status = $1, approved_by = $2, approved_at = NOW()
      WHERE id = $3
    `, [newStatus, req.user.id, id]);
    
    // 担当者ユーザーのステータス更新
    const userStatus = approved ? 'active' : 'inactive';
    await client.query(`
      UPDATE ${SCHEMA}.users 
      SET status = $1
      WHERE id IN (
        SELECT user_id FROM ${SCHEMA}.partner_users WHERE partner_id = $2
      )
    `, [userStatus, id]);
    
    await client.query('COMMIT');
    
    res.json({ message: `Partner ${newStatus}` });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error approving partner:', error);
    res.status(500).json({ error: 'Failed to approve partner' });
  } finally {
    client.release();
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`SELECT * FROM ${SCHEMA}.users WHERE id = $1`, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ワークフロー定義API
app.get('/api/workflows', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT w.*, u.full_name as creator_name 
      FROM ${SCHEMA}.workflows w 
      LEFT JOIN ${SCHEMA}.users u ON w.created_by = u.id
      ORDER BY w.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching workflows:', error);
    res.status(500).json({ error: 'Failed to fetch workflows' });
  }
});

app.get('/api/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`SELECT * FROM ${SCHEMA}.workflows WHERE id = $1`, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching workflow:', error);
    res.status(500).json({ error: 'Failed to fetch workflow' });
  }
});

app.post('/api/workflows', async (req, res) => {
  try {
    const { name, description, form_definition_id, definition_json, created_by = 1 } = req.body;
    const result = await pool.query(`
      INSERT INTO ${SCHEMA}.workflows (name, description, form_definition_id, definition_json, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [name, description, form_definition_id, definition_json, created_by]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating workflow:', error);
    res.status(500).json({ error: 'Failed to create workflow' });
  }
});

app.put('/api/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, form_definition_id, definition_json, status } = req.body;
    const result = await pool.query(`
      UPDATE ${SCHEMA}.workflows 
      SET name = $1, description = $2, form_definition_id = $3, definition_json = $4, status = COALESCE($5, status), updated_at = NOW()
      WHERE id = $6
      RETURNING *
    `, [name, description, form_definition_id, definition_json, status, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating workflow:', error);
    res.status(500).json({ error: 'Failed to update workflow' });
  }
});

app.delete('/api/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      DELETE FROM ${SCHEMA}.workflows WHERE id = $1 RETURNING *
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    
    res.json({ message: 'Workflow deleted successfully' });
  } catch (error) {
    console.error('Error deleting workflow:', error);
    res.status(500).json({ error: 'Failed to delete workflow' });
  }
});

// フォーム定義API
app.get('/api/forms', async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM ${SCHEMA}.form_definitions ORDER BY created_at DESC`);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching forms:', error);
    res.status(500).json({ error: 'Failed to fetch forms' });
  }
});

app.get('/api/forms/:formId', async (req, res) => {
  try {
    const { formId } = req.params;
    const result = await pool.query(`SELECT * FROM ${SCHEMA}.form_definitions WHERE form_id = $1`, [formId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching form:', error);
    res.status(500).json({ error: 'Failed to fetch form' });
  }
});

app.post('/api/forms', async (req, res) => {
  try {
    const { form_id, name, description, schema_json } = req.body;
    const result = await pool.query(`
      INSERT INTO ${SCHEMA}.form_definitions (form_id, name, description, schema_json)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [form_id, name, description, schema_json]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating form:', error);
    res.status(500).json({ error: 'Failed to create form' });
  }
});

app.put('/api/forms/:formId', async (req, res) => {
  try {
    const { formId } = req.params;
    const { name, description, schema_json } = req.body;
    const result = await pool.query(`
      UPDATE ${SCHEMA}.form_definitions 
      SET name = $1, description = $2, schema_json = $3, updated_at = NOW()
      WHERE form_id = $4
      RETURNING *
    `, [name, description, schema_json, formId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating form:', error);
    res.status(500).json({ error: 'Failed to update form' });
  }
});

app.delete('/api/forms/:formId', async (req, res) => {
  try {
    const { formId } = req.params;
    const result = await pool.query(`
      DELETE FROM ${SCHEMA}.form_definitions WHERE form_id = $1 RETURNING *
    `, [formId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    res.json({ message: 'Form deleted successfully' });
  } catch (error) {
    console.error('Error deleting form:', error);
    res.status(500).json({ error: 'Failed to delete form' });
  }
});

// 申請インスタンスAPI
app.get('/api/instances', authenticateToken, async (req, res) => {
  try {
    const { user_id, status } = req.query;
    const currentUserId = req.user.id;
    
    let query = `
      SELECT a.*, w.workflow_name, u.full_name as applicant_name
      FROM ${SCHEMA}.applications a
      JOIN ${SCHEMA}.workflows w ON a.workflow_id = w.id
      JOIN ${SCHEMA}.users u ON a.applicant_id = u.id
      WHERE a.applicant_id = $1
    `;
    const params = [currentUserId];
    
    if (status) {
      params.push(status);
      query += ` AND a.status = $${params.length}`;
    }
    
    query += ` ORDER BY a.created_at DESC`;
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching instances:', error);
    res.status(500).json({ error: 'Failed to fetch instances' });
  }
});

app.get('/api/instances/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT a.*, w.workflow_name, w.workflow_definition,
             u.full_name as applicant_name
      FROM ${SCHEMA}.applications a
      JOIN ${SCHEMA}.workflows w ON a.workflow_id = w.id
      JOIN ${SCHEMA}.users u ON a.applicant_id = u.id
      WHERE a.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Instance not found' });
    }
    
    // 承認履歴取得
    const history = await pool.query(`
      SELECT ah.*, u.full_name as approver_name
      FROM ${SCHEMA}.approval_history ah
      JOIN ${SCHEMA}.users u ON ah.approver_id = u.id
      WHERE ah.application_id = $1
      ORDER BY ah.created_at ASC
    `, [id]);
    
    const instance = {
      ...result.rows[0],
      history: history.rows
    };
    
    res.json(instance);
  } catch (error) {
    console.error('Error fetching instance:', error);
    res.status(500).json({ error: 'Failed to fetch instance' });
  }
});

app.post('/api/instances', authenticateToken, async (req, res) => {
  try {
    const { workflow_id, form_data } = req.body;
    const applicant_id = req.user.id;
    
    const result = await pool.query(`
      INSERT INTO ${SCHEMA}.applications (workflow_id, applicant_id, form_data, status)
      VALUES ($1, $2, $3, 'pending')
      RETURNING *
    `, [workflow_id, applicant_id, form_data]);
    
    // 承認履歴追加
    await pool.query(`
      INSERT INTO ${SCHEMA}.approval_history (application_id, approver_id, action, comments)
      VALUES ($1, $2, 'submit', '申請しました')
    `, [result.rows[0].id, applicant_id]);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating instance:', error);
    res.status(500).json({ error: 'Failed to create instance' });
  }
});

// 承認タスクAPI
app.get('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { status } = req.query;
    
    // 自分が承認者となっている申請を取得
    let query = `
      SELECT DISTINCT a.*, w.workflow_name, u.full_name as applicant_name
      FROM ${SCHEMA}.applications a
      JOIN ${SCHEMA}.workflows w ON a.workflow_id = w.id
      JOIN ${SCHEMA}.users u ON a.applicant_id = u.id
      WHERE a.status IN ('pending', 'in_progress')
      AND a.applicant_id != $1
    `;
    const params = [currentUserId];
    
    if (status) {
      params.push(status);
      query += ` AND a.status = $${params.length}`;
    }
    
    query += ` ORDER BY a.created_at DESC`;
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

app.post('/api/tasks/:id/approve', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const { comments } = req.body;
    const approverId = req.user.id;
    
    // 申請を承認済みに更新
    await client.query(`
      UPDATE ${SCHEMA}.applications 
      SET status = 'completed', updated_at = NOW()
      WHERE id = $1
    `, [id]);
    
    // 承認履歴追加
    await client.query(`
      INSERT INTO ${SCHEMA}.approval_history (application_id, approver_id, action, comments)
      VALUES ($1, $2, 'approve', $3)
    `, [id, approverId, comments || '承認しました']);
    
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error approving task:', error);
    res.status(500).json({ error: 'Failed to approve task' });
  } finally {
    client.release();
  }
});

app.post('/api/tasks/:id/reject', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const { comments } = req.body;
    const approverId = req.user.id;
    
    // 申請を却下に更新
    await client.query(`
      UPDATE ${SCHEMA}.applications 
      SET status = 'rejected', updated_at = NOW()
      WHERE id = $1
    `, [id]);
    
    // 承認履歴追加
    await client.query(`
      INSERT INTO ${SCHEMA}.approval_history (application_id, approver_id, action, comments)
      VALUES ($1, $2, 'reject', $3)
    `, [id, approverId, comments || '却下しました']);
    
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error rejecting task:', error);
    res.status(500).json({ error: 'Failed to reject task' });
  } finally {
    client.release();
  }
});

// ヘルスチェック
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
