const fs = require('fs');
const db = require('../config/db');

function removeUploadedFile(file) {
  if (file?.path) {
    fs.unlink(file.path, () => {});
  }
}

function validateProductInput(body) {
  const { name, category_id, price, discount_price, stock_quantity } = body;
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName || !category_id || price === undefined || price === '') {
    return { error: 'Name, category and price are required' };
  }
  const categoryIdNum = Number(category_id);
  if (!Number.isInteger(categoryIdNum) || categoryIdNum < 1) {
    return { error: 'Valid category is required' };
  }
  const priceNum = Number(price);
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    return { error: 'Price must be greater than zero' };
  }
  let discountValue = null;
  if (discount_price !== undefined && discount_price !== null && String(discount_price).trim() !== '') {
    const discountNum = Number(discount_price);
    if (!Number.isFinite(discountNum) || discountNum <= 0 || discountNum >= priceNum) {
      return { error: 'Discount price must be greater than zero and lower than the regular price' };
    }
    discountValue = discountNum;
  }
  if (stock_quantity === undefined || stock_quantity === null || String(stock_quantity).trim() === '') {
    return { error: 'Stock quantity must be zero or greater' };
  }
  const stockNum = Number(stock_quantity);
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    return { error: 'Stock quantity must be zero or greater' };
  }
  const trimmedDescription = typeof body.description === 'string' && body.description.trim()
    ? body.description.trim()
    : null;
  return {
    value: {
      name: trimmedName,
      description: trimmedDescription,
      category_id: categoryIdNum,
      price: priceNum,
      discount_price: discountValue,
      stock_quantity: stockNum
    }
  };
}

exports.listCategories = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM categories ORDER BY name');
    res.json(rows);
  } catch (error) { next(error); }
};

exports.createCategory = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ message: 'Category name is required' });
    const description = typeof req.body.description === 'string' && req.body.description.trim()
      ? req.body.description.trim()
      : null;
    const [result] = await db.execute(
      'INSERT INTO categories (name,description) VALUES (?,?)', [name, description]
    );
    res.status(201).json({ id: result.insertId, name, description });
  } catch (error) { next(error); }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ message: 'Category name is required' });
    const description = typeof req.body.description === 'string' && req.body.description.trim()
      ? req.body.description.trim()
      : null;
    const [result] = await db.execute('UPDATE categories SET name=?, description=? WHERE id=?',
      [name, description, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category updated' });
  } catch (error) { next(error); }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const [[refs]] = await db.execute(
      'SELECT COUNT(*) AS product_count FROM products WHERE category_id=?',
      [req.params.id]
    );
    if (Number(refs.product_count) > 0) {
      return res.status(409).json({
        message: 'Unable to delete category. Remove or reassign its products first.'
      });
    }
    const [result] = await db.execute('DELETE FROM categories WHERE id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted' });
  } catch (error) { next(error); }
};

exports.listProducts = async (req, res, next) => {
  try {
    const { category, search, sort, availability, discount } = req.query;
    const clauses = [];
    const params = [];
    if (category) { clauses.push('c.name = ?'); params.push(category); }
    if (search) { clauses.push('(p.name LIKE ? OR p.description LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    if (availability === 'in') clauses.push('p.stock_quantity > 0');
    if (availability === 'out') clauses.push('p.stock_quantity = 0');
    if (discount === 'true') clauses.push('p.discount_price IS NOT NULL');
    let order = 'p.created_at DESC';
    if (sort === 'price-asc') order = 'COALESCE(p.discount_price,p.price) ASC';
    if (sort === 'price-desc') order = 'COALESCE(p.discount_price,p.price) DESC';
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.execute(
      `SELECT p.*, c.name AS category,
        COALESCE(p.discount_price,p.price) AS effective_price
       FROM products p JOIN categories c ON c.id=p.category_id
       ${where} ORDER BY ${order}`, params
    );
    res.json(rows);
  } catch (error) { next(error); }
};

exports.getProduct = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, c.name AS category FROM products p
       JOIN categories c ON c.id=p.category_id WHERE p.id=?`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Product not found' });
    res.json(rows[0]);
  } catch (error) { next(error); }
};

exports.bestSellingProducts = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, c.name AS category,
              COALESCE(p.discount_price,p.price) AS effective_price,
              SUM(oi.quantity) AS quantity_sold
       FROM order_items oi
       JOIN orders o ON o.id=oi.order_id
       JOIN products p ON p.id=oi.product_id
       JOIN categories c ON c.id=p.category_id
       WHERE o.status='Delivered'
       GROUP BY p.id,c.name
       ORDER BY quantity_sold DESC
       LIMIT 8`
    );
    res.json(rows);
  } catch (error) { next(error); }
};

exports.createProduct = async (req, res, next) => {
  try {
    const { error, value } = validateProductInput(req.body);
    if (error) {
      removeUploadedFile(req.file);
      return res.status(400).json({ message: error });
    }
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : req.body.image_url || null;
    const [result] = await db.execute(
      `INSERT INTO products (name,description,category_id,price,discount_price,stock_quantity,image_url,is_available)
       VALUES (?,?,?,?,?,?,?,?)`,
      [value.name, value.description, value.category_id, value.price, value.discount_price,
       value.stock_quantity, imageUrl, value.stock_quantity > 0]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    removeUploadedFile(req.file);
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { error, value } = validateProductInput(req.body);
    if (error) {
      removeUploadedFile(req.file);
      return res.status(400).json({ message: error });
    }
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : req.body.image_url;
    const [existing] = await db.execute('SELECT image_url FROM products WHERE id=?', [req.params.id]);
    if (!existing.length) {
      removeUploadedFile(req.file);
      return res.status(404).json({ message: 'Product not found' });
    }
    await db.execute(
      `UPDATE products SET name=?,description=?,category_id=?,price=?,discount_price=?,
       stock_quantity=?,image_url=COALESCE(?,image_url),is_available=? WHERE id=?`,
      [value.name, value.description, value.category_id, value.price, value.discount_price,
       value.stock_quantity, imageUrl || null, value.stock_quantity > 0, req.params.id]
    );
    res.json({ message: 'Product updated' });
  } catch (error) {
    removeUploadedFile(req.file);
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const [products] = await db.execute('SELECT id FROM products WHERE id=?', [req.params.id]);
    if (!products.length) return res.status(404).json({ message: 'Product not found' });
    const [[references]] = await db.execute(
      `SELECT
         (SELECT COUNT(*) FROM order_items WHERE product_id=?) AS order_count,
         (SELECT COUNT(*) FROM cart_items WHERE product_id=?) AS cart_count`,
      [req.params.id, req.params.id]
    );
    if (Number(references.order_count) > 0) {
      return res.status(409).json({ message: 'This product has order history and cannot be deleted.' });
    }
    if (Number(references.cart_count) > 0) {
      return res.status(409).json({ message: 'This product is in a customer cart. Remove it from carts before deleting it.' });
    }
    await db.execute('DELETE FROM products WHERE id=?', [req.params.id]);
    res.json({ message: 'Product deleted' });
  } catch (error) { next(error); }
};
