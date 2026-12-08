const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, mobile, address } = req.body;
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || typeof confirmPassword !== 'string') {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Invalid email address' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();
    if (!normalizedName) return res.status(400).json({ message: 'Name is required' });
    const normalizedMobile = typeof mobile === 'string' && mobile.trim() ? mobile.trim() : null;
    const normalizedAddress = typeof address === 'string' && address.trim() ? address.trim() : null;
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      'INSERT INTO users (name,email,password_hash,mobile,address,role) VALUES (?,?,?,?,?,\'customer\')',
      [normalizedName, normalizedEmail, passwordHash, normalizedMobile, normalizedAddress]
    );
    const user = {
      id: result.insertId,
      name: normalizedName,
      email: normalizedEmail,
      mobile: normalizedMobile,
      address: normalizedAddress,
      role: 'customer'
    };
    res.status(201).json({ token: tokenFor(user), user });
  } catch (error) { next(error); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const [rows] = await db.execute(
      'SELECT id,name,email,password_hash,mobile,address,role FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );
    if (!rows.length) return res.status(401).json({ message: 'Invalid email or password' });
    const user = rows[0];
    if (!(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const safeUser = { id: user.id, name: user.name, email: user.email, mobile: user.mobile, address: user.address, role: user.role };
    res.json({ token: tokenFor(user), user: safeUser });
  } catch (error) { next(error); }
};

exports.profile = (req, res) => res.json({ user: req.user });

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, mobile, address, password } = req.body;
    let nextName = req.user.name;
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ message: 'Name is required' });
      }
      nextName = name.trim();
    }
    const nextMobile = mobile === undefined ? req.user.mobile : (typeof mobile === 'string' && mobile.trim() ? mobile.trim() : null);
    const nextAddress = address === undefined ? req.user.address : (typeof address === 'string' && address.trim() ? address.trim() : null);
    let query = 'UPDATE users SET name = ?, mobile = ?, address = ?';
    const params = [nextName, nextMobile, nextAddress];
    if (password !== undefined && password !== '') {
      if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters' });
      }
      query += ', password_hash = ?';
      params.push(await bcrypt.hash(password, 12));
    }
    query += ' WHERE id = ?';
    params.push(req.user.id);
    await db.execute(query, params);
    const [rows] = await db.execute(
      'SELECT id,name,email,mobile,address,role FROM users WHERE id = ?', [req.user.id]
    );
    res.json({ user: rows[0] });
  } catch (error) { next(error); }
};
