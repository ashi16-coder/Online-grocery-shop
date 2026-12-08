require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function main() {
  const [name, email, password] = [
    process.env.ADMIN_NAME || 'FreshMart Admin',
    process.env.ADMIN_EMAIL || 'admin@freshmart.com',
    process.env.ADMIN_PASSWORD || 'Admin@123'
  ];
  const hash = await bcrypt.hash(password, 12);
  await db.execute(
    `INSERT INTO users (name,email,password_hash,mobile,address,role)
     VALUES (?,?,?,?,?, 'admin')
     ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role='admin'`,
    [name, email, hash, null, null]
  );
  console.log(`Admin ready: ${email}`);
  await db.end();
}
main().catch(async error => { console.error(error); process.exit(1); });
