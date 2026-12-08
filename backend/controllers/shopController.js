const db = require('../config/db');

async function getCartId(connection, customerId) {
  await connection.execute('INSERT IGNORE INTO cart (customer_id) VALUES (?)', [customerId]);
  const [rows] = await connection.execute('SELECT id FROM cart WHERE customer_id=?', [customerId]);
  return rows[0].id;
}

exports.getCart = async (req, res, next) => {
  try {
    const [cartRows] = await db.execute('SELECT id FROM cart WHERE customer_id=?', [req.user.id]);
    if (!cartRows.length) return res.json({ items: [], subtotal: 0, totalQuantity: 0 });
    const [items] = await db.execute(
      `SELECT ci.id,ci.product_id,ci.quantity,ci.price_at_addition,ci.added_at,
              p.name,p.image_url,p.stock_quantity,c.name AS category
       FROM cart_items ci JOIN products p ON p.id=ci.product_id
       JOIN categories c ON c.id=p.category_id
       WHERE ci.cart_id=? ORDER BY ci.added_at DESC`, [cartRows[0].id]
    );
    const subtotal = items.reduce((sum, item) => sum + Number(item.price_at_addition) * item.quantity, 0);
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    res.json({ items, subtotal, totalQuantity });
  } catch (error) { next(error); }
};

exports.addToCart = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const cartId = await getCartId(connection, req.user.id);
    const productId = Number(req.body.productId);
    if (!Number.isInteger(productId) || productId < 1) {
      await connection.rollback();
      return res.status(400).json({ message: 'Valid productId is required' });
    }
    const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      await connection.rollback();
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }
    const [products] = await connection.execute(
      'SELECT id,name,COALESCE(discount_price,price) AS price,stock_quantity FROM products WHERE id=? FOR UPDATE',
      [productId]
    );
    if (!products.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }
    const product = products[0];
    const [cartItems] = await connection.execute(
      'SELECT COALESCE(SUM(quantity),0) AS quantity FROM cart_items WHERE cart_id=? AND product_id=?',
      [cartId, product.id]
    );
    if (product.stock_quantity < quantity + Number(cartItems[0].quantity)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Insufficient stock' });
    }
    await connection.execute(
      `INSERT INTO cart_items (cart_id,product_id,quantity,price_at_addition,added_at)
       VALUES (?,?,?,?,CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
      [cartId, product.id, quantity, product.price, quantity]
    );
    await connection.commit();
    res.status(201).json({ message: 'Added to cart' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally { connection.release(); }
};

exports.updateCartItem = async (req, res, next) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: 'Quantity must be at least 1' });
    const [stockRows] = await db.execute(
      `SELECT p.stock_quantity FROM cart_items ci JOIN cart c ON c.id=ci.cart_id
       JOIN products p ON p.id=ci.product_id WHERE ci.id=? AND c.customer_id=?`,
      [req.params.id, req.user.id]
    );
    if (!stockRows.length) return res.status(404).json({ message: 'Cart item not found' });
    if (quantity > stockRows[0].stock_quantity) return res.status(400).json({ message: 'Insufficient stock' });
    await db.execute(
      `UPDATE cart_items ci JOIN cart c ON c.id=ci.cart_id
       SET ci.quantity=? WHERE ci.id=? AND c.customer_id=?`,
      [quantity, req.params.id, req.user.id]
    );
    res.json({ message: 'Cart updated' });
  } catch (error) { next(error); }
};

exports.removeCartItem = async (req, res, next) => {
  try {
    await db.execute(
      `DELETE ci FROM cart_items ci JOIN cart c ON c.id=ci.cart_id
       WHERE ci.id=? AND c.customer_id=?`, [req.params.id, req.user.id]
    );
    res.json({ message: 'Cart item removed' });
  } catch (error) { next(error); }
};

exports.clearCart = async (req, res, next) => {
  try {
    await db.execute(
      'DELETE ci FROM cart_items ci JOIN cart c ON c.id=ci.cart_id WHERE c.customer_id=?',
      [req.user.id]
    );
    res.json({ message: 'Cart cleared' });
  } catch (error) { next(error); }
};

exports.createOrder = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [cartRows] = await connection.execute('SELECT id FROM cart WHERE customer_id=?', [req.user.id]);
    if (!cartRows.length) throw Object.assign(new Error('Cart is empty'), { status: 400 });
    const cartId = cartRows[0].id;
    const [items] = await connection.execute(
      `SELECT ci.product_id,ci.quantity,ci.price_at_addition,p.stock_quantity,p.name
       FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=? FOR UPDATE`,
      [cartId]
    );
    if (!items.length) throw Object.assign(new Error('Cart is empty'), { status: 400 });
    for (const item of items) {
      if (item.stock_quantity < item.quantity) throw Object.assign(new Error(`Insufficient stock for ${item.name}`), { status: 400 });
    }
    const subtotal = Number(items.reduce((sum, item) => sum + Number(item.price_at_addition) * item.quantity, 0).toFixed(2));
    const delivery = subtotal >= 499 ? 0 : 49;
    const total = Number((subtotal + delivery).toFixed(2));
    if (req.body.paymentMethod !== 'COD') {
      throw Object.assign(new Error('Only Cash on Delivery is available'), { status: 400 });
    }
    const address = String(req.body.address || req.user.address || '').trim();
    if (!address) throw Object.assign(new Error('Delivery address is required'), { status: 400 });
    const orderNumber = `FM-${Date.now()}-${req.user.id}`;
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (order_number,customer_id,total_amount,delivery_address,status)
       VALUES (?,?,?,?, 'Order Placed')`,
      [orderNumber, req.user.id, total, address]
    );
    for (const item of items) {
      await connection.execute(
        'INSERT INTO order_items (order_id,product_id,quantity,price_at_purchase) VALUES (?,?,?,?)',
        [orderResult.insertId, item.product_id, item.quantity, item.price_at_addition]
      );
      const [stockUpdate] = await connection.execute(
        'UPDATE products SET stock_quantity=stock_quantity-?,is_available=(stock_quantity>0) WHERE id=? AND stock_quantity>=?',
        [item.quantity, item.product_id, item.quantity]
      );
      if (!stockUpdate.affectedRows) {
        throw Object.assign(new Error(`Insufficient stock for ${item.name}`), { status: 400 });
      }
    }
    await connection.execute(
      'INSERT INTO payments (order_id,payment_method,amount,status) VALUES (?, ?, ?, ?)',
      [orderResult.insertId, req.body.paymentMethod === 'ONLINE' ? 'ONLINE' : 'COD', total,
       req.body.paymentMethod === 'ONLINE' ? 'Paid' : 'Pending']
    );
    await connection.execute('DELETE FROM cart_items WHERE cart_id=?', [cartId]);
    await connection.commit();
    res.status(201).json({ orderId: orderResult.insertId, orderNumber, total });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally { connection.release(); }
};

exports.listOrders = async (req, res, next) => {
  try {
    const allowedStatuses = ['Order Placed', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];
    const clauses = [];
    const params = [];
    if (req.user.role === 'customer') {
      clauses.push('o.customer_id=?');
      params.push(req.user.id);
    }
    if (req.query.status && allowedStatuses.includes(req.query.status)) {
      clauses.push('o.status=?');
      params.push(req.query.status);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.execute(
      `SELECT o.*,u.name,u.email,u.mobile
       FROM orders o JOIN users u ON u.id=o.customer_id
       ${where} ORDER BY o.order_date DESC`,
      params
    );
    res.json(rows);
  } catch (error) { next(error); }
};

exports.getOrder = async (req, res, next) => {
  try {
    const [orders] = await db.execute(
      `SELECT o.*,u.name,u.email,u.mobile FROM orders o JOIN users u ON u.id=o.customer_id WHERE o.id=?`,
      [req.params.id]
    );
    if (!orders.length) return res.status(404).json({ message: 'Order not found' });
    const order = orders[0];
    if (req.user.role !== 'admin' && order.customer_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const [items] = await db.execute(
      `SELECT oi.*,p.name,p.image_url FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=?`,
      [req.params.id]
    );
    const [payments] = await db.execute('SELECT * FROM payments WHERE order_id=?', [req.params.id]);
    res.json({ ...order, items, payment: payments[0] || null });
  } catch (error) { next(error); }
};

exports.updateOrderStatus = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const allowed = ['Order Placed','Confirmed','Packed','Out for Delivery','Delivered','Cancelled'];
    if (!allowed.includes(req.body.status)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Invalid status' });
    }
    if (req.user.role === 'customer') {
      if (req.body.status !== 'Cancelled') {
        await connection.rollback();
        return res.status(403).json({ message: 'Customers may only cancel orders' });
      }
      const [owned] = await connection.execute(
        `SELECT id,status FROM orders WHERE id=? AND customer_id=? FOR UPDATE`,
        [req.params.id, req.user.id]
      );
      if (!owned.length) {
        await connection.rollback();
        return res.status(403).json({ message: 'Forbidden' });
      }
      if (!['Order Placed','Confirmed'].includes(owned[0].status)) {
        await connection.rollback();
        return res.status(400).json({ message: 'This order can no longer be cancelled' });
      }
    }
    const [beforeRows] = await connection.execute('SELECT status FROM orders WHERE id=? FOR UPDATE', [req.params.id]);
    if (!beforeRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }
    if (beforeRows[0].status === req.body.status) {
      await connection.commit();
      return res.json({ message: 'Order status unchanged' });
    }
    if (beforeRows[0].status === 'Cancelled') {
      await connection.rollback();
      return res.status(400).json({ message: 'Cancelled orders cannot be updated' });
    }
    if (beforeRows[0].status === 'Delivered' && req.body.status === 'Cancelled') {
      await connection.rollback();
      return res.status(400).json({ message: 'Delivered orders cannot be cancelled' });
    }
    await connection.execute('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id]);
    if (req.body.status === 'Delivered') {
      await connection.execute(
        `UPDATE payments SET status='Paid',paid_at=COALESCE(paid_at,CURRENT_TIMESTAMP)
         WHERE order_id=? AND payment_method='COD'`,
        [req.params.id]
      );
    }
    if (req.body.status === 'Cancelled') {
      const [items] = await connection.execute('SELECT product_id,quantity FROM order_items WHERE order_id=?', [req.params.id]);
      for (const item of items) {
        await connection.execute(
          'UPDATE products SET stock_quantity=stock_quantity+?,is_available=TRUE WHERE id=?',
          [item.quantity, item.product_id]
        );
      }
      await connection.execute(
        `UPDATE payments SET status='Refunded' WHERE order_id=? AND payment_method='ONLINE'`,
        [req.params.id]
      );
    }
    await connection.commit();
    res.json({ message: 'Order status updated' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};
