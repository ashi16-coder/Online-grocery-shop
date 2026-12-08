const db = require('../config/db');

exports.submit = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    if (typeof name !== 'string' || typeof email !== 'string' || typeof subject !== 'string' || typeof message !== 'string') {
      return res.status(400).json({ message: 'All contact fields are required' });
    }
    const trimmed = {
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim()
    };
    if (!trimmed.name || !trimmed.email || !trimmed.subject || !trimmed.message) {
      return res.status(400).json({ message: 'All contact fields are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed.email)) {
      return res.status(400).json({ message: 'Invalid email address' });
    }
    await db.execute(
      'INSERT INTO contact_messages (name,email,subject,message) VALUES (?,?,?,?)',
      [trimmed.name, trimmed.email, trimmed.subject, trimmed.message]
    );
    res.status(201).json({ message: 'Your message has been sent' });
  } catch (error) { next(error); }
};

exports.list = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) { next(error); }
};
