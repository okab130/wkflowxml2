import pkg from 'pg';
const { Pool } = pkg;
import bcrypt from 'bcrypt';

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'workflow_db',
  password: 'postgres',
  port: 5432,
});

async function testLogin() {
  try {
    // Check user exists
    const result = await pool.query(
      'SELECT id, username, email, user_type, password_hash FROM users WHERE email = $1',
      ['admin@example.com']
    );

    console.log('User found:', result.rows.length);
    if (result.rows.length > 0) {
      const user = result.rows[0];
      console.log('User data:', {
        id: user.id,
        username: user.username,
        email: user.email,
        user_type: user.user_type,
        hash_length: user.password_hash ? user.password_hash.length : 0,
        hash_start: user.password_hash ? user.password_hash.substring(0, 10) : 'NULL',
      });

      // Test password
      const testPassword = 'password123';
      if (user.password_hash) {
        const match = await bcrypt.compare(testPassword, user.password_hash);
        console.log(`Password "${testPassword}" matches:`, match);
      } else {
        console.log('No password_hash found!');
      }
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

testLogin();
