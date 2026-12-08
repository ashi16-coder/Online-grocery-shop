const db = require('../config/db');
const LOW_STOCK_THRESHOLD = 10;

exports.dashboard = async (req, res, next) => {
  try {
    const [[totals]] = await db.execute(`
      SELECT
        (SELECT COUNT(*) FROM products) AS totalProducts,
        (SELECT COUNT(*) FROM users WHERE role='customer') AS totalCustomers,
        (SELECT COUNT(*) FROM orders) AS totalOrders,
        (SELECT COUNT(*) FROM orders WHERE status NOT IN ('Delivered','Cancelled')) AS pendingOrders,
        (SELECT COUNT(*) FROM orders WHERE status='Delivered') AS completedOrders,
        (SELECT COALESCE(SUM(total_amount),0) FROM orders WHERE status='Delivered') AS totalSales,
        (SELECT COUNT(*) FROM products WHERE stock_quantity<=?) AS lowStockProducts`,
      [LOW_STOCK_THRESHOLD]);
    res.json({ ...totals, lowStockThreshold: LOW_STOCK_THRESHOLD });
  } catch (error) { next(error); }
};

exports.customers = async (req, res, next) => {
  try {
    const search = req.query.search;
    let query = `SELECT u.id,u.name,u.email,u.mobile,u.address,u.created_at,
                        COUNT(o.id) AS order_count
                 FROM users u LEFT JOIN orders o ON o.customer_id=u.id
                 WHERE u.role='customer'`;
    const params = [];
    if (search) { query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.mobile LIKE ?)'; params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    query += ' GROUP BY u.id ORDER BY u.created_at DESC';
    const [rows] = await db.execute(query, params);
    res.json(rows);
  } catch (error) { next(error); }
};

exports.sales = async (req, res, next) => {
  try {
    const [daily] = await db.query(`
      SELECT DATE(order_date) AS period, SUM(total_amount) AS revenue, COUNT(*) AS orders
      FROM orders WHERE status='Delivered' AND order_date >= DATE_SUB(CURDATE(),INTERVAL 30 DAY)
      GROUP BY DATE(order_date) ORDER BY period`);
    const [best] = await db.query(`
      SELECT p.id,p.name,p.image_url,SUM(oi.quantity) AS quantity_sold,
             SUM(oi.quantity*oi.price_at_purchase) AS revenue
      FROM order_items oi JOIN products p ON p.id=oi.product_id
      JOIN orders o ON o.id=oi.order_id WHERE o.status='Delivered'
      GROUP BY p.id,p.name,p.image_url ORDER BY quantity_sold DESC LIMIT 10`);
    const [weekly] = await db.query(`
      SELECT YEARWEEK(order_date) AS period, SUM(total_amount) AS revenue
      FROM orders WHERE status='Delivered' GROUP BY YEARWEEK(order_date) ORDER BY period DESC LIMIT 12`);
    const [monthly] = await db.query(`
      SELECT DATE_FORMAT(order_date,'%Y-%m') AS period, SUM(total_amount) AS revenue
      FROM orders WHERE status='Delivered' GROUP BY DATE_FORMAT(order_date,'%Y-%m') ORDER BY period DESC LIMIT 12`);
    res.json({ daily, weekly, monthly, bestSelling: best });
  } catch (error) { next(error); }
};

exports.inventory = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*,c.name AS category FROM products p JOIN categories c ON c.id=p.category_id
       ORDER BY p.stock_quantity ASC,p.name`
    );
    res.json(rows);
  } catch (error) { next(error); }
};
