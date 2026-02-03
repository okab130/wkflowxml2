import bcrypt from 'bcrypt';
import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function createTestUsers() {
  try {
    const password = 'password123';
    const hashedPassword = await bcrypt.hash(password, 10);

    const users = [
      {
        username: 'admin',
        full_name: '管理者',
        email: 'admin@example.com',
        user_type: 'admin',
        role: 'admin',
      },
      {
        username: 'yamada',
        full_name: '山田太郎',
        email: 'yamada@example.com',
        user_type: 'internal',
        role: 'staff',
      },
      {
        username: 'tanaka',
        full_name: '田中花子',
        email: 'tanaka@example.com',
        user_type: 'internal',
        role: 'manager',
      },
    ];

    for (const user of users) {
      const result = await pool.query(
        `INSERT INTO wkflowxml2.users (username, full_name, email, password_hash, user_type, role, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         ON CONFLICT (email) DO UPDATE SET
           password_hash = EXCLUDED.password_hash,
           full_name = EXCLUDED.full_name,
           user_type = EXCLUDED.user_type,
           role = EXCLUDED.role,
           status = EXCLUDED.status
         RETURNING id, username, email`,
        [user.username, user.full_name, user.email, hashedPassword, user.user_type, user.role]
      );
      console.log(`Created/Updated user:`, result.rows[0]);
    }

    console.log('\nAll test users created successfully!');
    console.log('Password for all users: password123');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

createTestUsers();
