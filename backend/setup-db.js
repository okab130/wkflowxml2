import pool from './db.js';
import dotenv from 'dotenv';

dotenv.config();

const SCHEMA = process.env.DB_SCHEMA || 'wkflowxml2';

async function setupDatabase() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Setting up database...');
    
    // スキーマ作成
    await client.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`);
    await client.query(`SET search_path TO ${SCHEMA}`);
    
    // ユーザーテーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.users (
        id BIGSERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        full_name VARCHAR(200) NOT NULL,
        email VARCHAR(200),
        role VARCHAR(50) DEFAULT 'user',
        department VARCHAR(100),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // ワークフロー定義テーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.workflows (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        definition_json JSONB NOT NULL,
        status VARCHAR(50) DEFAULT 'draft',
        version INT DEFAULT 1,
        created_by BIGINT REFERENCES ${SCHEMA}.users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // フォーム定義テーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.form_definitions (
        id BIGSERIAL PRIMARY KEY,
        form_id VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        schema_json JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // ワークフローインスタンステーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.workflow_instances (
        id BIGSERIAL PRIMARY KEY,
        workflow_id BIGINT REFERENCES ${SCHEMA}.workflows(id),
        status VARCHAR(50) DEFAULT 'pending',
        applicant_id BIGINT REFERENCES ${SCHEMA}.users(id),
        current_node_id VARCHAR(100),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        completed_at TIMESTAMP
      )
    `);
    
    // フォームデータテーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.form_data (
        id BIGSERIAL PRIMARY KEY,
        instance_id BIGINT REFERENCES ${SCHEMA}.workflow_instances(id),
        form_schema JSONB NOT NULL,
        form_values JSONB NOT NULL,
        attachments JSONB DEFAULT '[]',
        version INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // 承認タスクテーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.approval_tasks (
        id BIGSERIAL PRIMARY KEY,
        instance_id BIGINT REFERENCES ${SCHEMA}.workflow_instances(id),
        node_id VARCHAR(100) NOT NULL,
        assignee_id BIGINT REFERENCES ${SCHEMA}.users(id),
        status VARCHAR(50) DEFAULT 'pending',
        due_date TIMESTAMP,
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // 承認履歴テーブル
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${SCHEMA}.approval_history (
        id BIGSERIAL PRIMARY KEY,
        instance_id BIGINT REFERENCES ${SCHEMA}.workflow_instances(id),
        task_id BIGINT REFERENCES ${SCHEMA}.approval_tasks(id),
        user_id BIGINT REFERENCES ${SCHEMA}.users(id),
        action VARCHAR(50) NOT NULL,
        comment TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // インデックス作成
    await client.query(`CREATE INDEX IF NOT EXISTS idx_form_values_gin ON ${SCHEMA}.form_data USING GIN (form_values)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_attachments_gin ON ${SCHEMA}.form_data USING GIN (attachments)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_instance_id ON ${SCHEMA}.form_data(instance_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_workflow_instances_status ON ${SCHEMA}.workflow_instances(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_approval_tasks_assignee ON ${SCHEMA}.approval_tasks(assignee_id, status)`);
    
    console.log('✅ Database schema created successfully!');
    
    // サンプルデータ挿入
    console.log('📝 Inserting sample data...');
    
    // サンプルユーザー
    await client.query(`
      INSERT INTO ${SCHEMA}.users (username, full_name, email, role, department)
      VALUES 
        ('yamada', '山田太郎', 'yamada@example.com', 'user', '営業部'),
        ('suzuki', '鈴木一郎', 'suzuki@example.com', 'manager', '営業部'),
        ('tanaka', '田中花子', 'tanaka@example.com', 'director', '営業部')
      ON CONFLICT (username) DO NOTHING
    `);
    
    // サンプルフォーム定義
    const formDefinition = {
      form_id: 'purchase_form',
      name: '備品購入申請フォーム',
      fields: [
        {
          id: 'title',
          type: 'text',
          label: '申請タイトル',
          required: true,
          placeholder: '例: ノートPC購入'
        },
        {
          id: 'department',
          type: 'select',
          label: '部署',
          required: true,
          options: [
            { value: '営業部', label: '営業部' },
            { value: '開発部', label: '開発部' },
            { value: '総務部', label: '総務部' }
          ]
        },
        {
          id: 'amount',
          type: 'number',
          label: '合計金額（円）',
          required: true,
          min: 0
        },
        {
          id: 'items',
          type: 'table',
          label: '購入明細',
          columns: [
            { id: 'item_name', label: '品名', type: 'text' },
            { id: 'quantity', label: '数量', type: 'number' },
            { id: 'unit_price', label: '単価', type: 'number' }
          ]
        },
        {
          id: 'purpose',
          type: 'textarea',
          label: '購入理由',
          required: true,
          rows: 4
        },
        {
          id: 'attachments',
          type: 'file',
          label: '見積書添付',
          accept: '.pdf,.xlsx,.xls',
          multiple: true
        }
      ]
    };
    
    await client.query(`
      INSERT INTO ${SCHEMA}.form_definitions (form_id, name, description, schema_json)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (form_id) DO UPDATE SET schema_json = $4, updated_at = NOW()
    `, [
      formDefinition.form_id,
      formDefinition.name,
      '備品購入申請用のフォーム',
      JSON.stringify(formDefinition)
    ]);
    
    // サンプルワークフロー定義
    const workflowDefinition = {
      nodes: [
        {
          id: 'node_start',
          type: 'start',
          position: { x: 250, y: 50 },
          data: { label: '開始' }
        },
        {
          id: 'node_application',
          type: 'application',
          position: { x: 250, y: 150 },
          data: { 
            label: '申請',
            form_id: 'purchase_form'
          }
        },
        {
          id: 'node_condition',
          type: 'condition',
          position: { x: 250, y: 250 },
          data: { 
            label: '金額判定',
            condition: {
              field: 'amount',
              branches: [
                { operator: '<=', value: 50000, target: 'node_manager' },
                { operator: '<=', value: 300000, target: 'node_director' },
                { operator: '>', value: 300000, target: 'node_executive' }
              ]
            }
          }
        },
        {
          id: 'node_manager',
          type: 'approval',
          position: { x: 100, y: 400 },
          data: { 
            label: '課長承認',
            assignee: { type: 'role', value: 'manager' },
            form_id: 'purchase_form'
          }
        },
        {
          id: 'node_director',
          type: 'approval',
          position: { x: 250, y: 400 },
          data: { 
            label: '部長承認',
            assignee: { type: 'role', value: 'director' },
            form_id: 'purchase_form'
          }
        },
        {
          id: 'node_executive',
          type: 'approval',
          position: { x: 400, y: 400 },
          data: { 
            label: '役員承認',
            assignee: { type: 'role', value: 'executive' },
            form_id: 'purchase_form'
          }
        },
        {
          id: 'node_end',
          type: 'end',
          position: { x: 250, y: 550 },
          data: { label: '完了' }
        }
      ],
      edges: [
        { id: 'e1', source: 'node_start', target: 'node_application' },
        { id: 'e2', source: 'node_application', target: 'node_condition' },
        { id: 'e3', source: 'node_condition', target: 'node_manager', label: '≤50,000円' },
        { id: 'e4', source: 'node_condition', target: 'node_director', label: '≤300,000円' },
        { id: 'e5', source: 'node_condition', target: 'node_executive', label: '>300,000円' },
        { id: 'e6', source: 'node_manager', target: 'node_end' },
        { id: 'e7', source: 'node_director', target: 'node_end' },
        { id: 'e8', source: 'node_executive', target: 'node_end' }
      ]
    };
    
    const userId = await client.query(`SELECT id FROM ${SCHEMA}.users WHERE username = 'yamada' LIMIT 1`);
    
    await client.query(`
      INSERT INTO ${SCHEMA}.workflows (name, description, definition_json, status, created_by)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT DO NOTHING
    `, [
      '備品購入承認フロー',
      '金額に応じて承認ルートが変わる備品購入フロー',
      JSON.stringify(workflowDefinition),
      'active',
      userId.rows[0]?.id || 1
    ]);
    
    console.log('✅ Sample data inserted successfully!');
    console.log('🎉 Database setup complete!');
    
  } catch (error) {
    console.error('❌ Error setting up database:', error);
    throw error;
  } finally {
    client.release();
  }
}

setupDatabase()
  .then(() => {
    console.log('✨ All done!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Failed:', err);
    process.exit(1);
  });
