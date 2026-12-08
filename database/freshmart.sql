CREATE DATABASE IF NOT EXISTS freshmart_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE freshmart_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  mobile VARCHAR(20),
  address TEXT,
  role ENUM('admin','customer') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  category_id INT UNSIGNED NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  discount_price DECIMAL(10,2),
  stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
  INDEX idx_products_category (category_id),
  INDEX idx_products_price (price)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  price_at_addition DECIMAL(10,2) NOT NULL,
  added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES cart(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id),
  UNIQUE KEY uq_cart_product (cart_id, product_id),
  INDEX idx_cart_items_added (added_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(30) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(10,2) NOT NULL,
  delivery_address TEXT NOT NULL,
  status ENUM('Order Placed','Confirmed','Packed','Out for Delivery','Delivered','Cancelled') NOT NULL DEFAULT 'Order Placed',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  INDEX idx_orders_status (status),
  INDEX idx_orders_date (order_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  price_at_purchase DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  payment_method ENUM('COD','ONLINE') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('Pending','Paid','Failed','Refunded') NOT NULL DEFAULT 'Pending',
  paid_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO categories (name, description) VALUES
('Fruits','Fresh seasonal fruits'),
('Vegetables','Farm-fresh vegetables'),
('Dairy Products','Milk and dairy essentials'),
('Bakery Items','Fresh bread and bakery products'),
('Rice and Grains','Rice, wheat and grains'),
('Snacks','Everyday snacks'),
('Beverages','Juices, tea and coffee'),
('Household Essentials','Cleaning and household products'),
('Personal Care','Health and personal care');

INSERT IGNORE INTO products (name,description,category_id,price,discount_price,stock_quantity,image_url) VALUES
('Fresh Apples','Crisp and juicy red apples',(SELECT id FROM categories WHERE name='Fruits'),120,105,80,'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6'),
('Bananas','Naturally sweet ripe bananas',(SELECT id FROM categories WHERE name='Fruits'),60,55,120,'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e'),
('Fresh Oranges','Sweet vitamin C rich oranges',(SELECT id FROM categories WHERE name='Fruits'),90,78,70,'https://images.unsplash.com/photo-1547514701-42782101795e'),
('Tomatoes','Fresh red cooking tomatoes',(SELECT id FROM categories WHERE name='Vegetables'),45,40,100,'https://images.unsplash.com/photo-1546094096-0df4bcaaa812'),
('Potatoes','Versatile farm potatoes',(SELECT id FROM categories WHERE name='Vegetables'),38,35,150,'https://images.unsplash.com/photo-1518977676601-b53f82aba655'),
('Fresh Spinach','Clean green spinach bunch',(SELECT id FROM categories WHERE name='Vegetables'),30,25,60,'https://images.unsplash.com/photo-1576045057995-568f588f82fb'),
('Fresh Milk','1 litre toned fresh milk',(SELECT id FROM categories WHERE name='Dairy Products'),58,55,90,'https://images.unsplash.com/photo-1563636619-e9143da7973b'),
('Greek Yogurt','Creamy protein-rich yogurt',(SELECT id FROM categories WHERE name='Dairy Products'),95,85,40,'https://images.unsplash.com/photo-1488477181946-6428a0291777'),
('Butter','Smooth salted cooking butter',(SELECT id FROM categories WHERE name='Dairy Products'),260,245,35,'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d'),
('Whole Wheat Bread','Soft 400 g whole wheat loaf',(SELECT id FROM categories WHERE name='Bakery Items'),55,50,45,'https://images.unsplash.com/photo-1509440159596-0249088772ff'),
('Brown Bread','Healthy 400 g brown bread',(SELECT id FROM categories WHERE name='Bakery Items'),65,60,35,'https://images.unsplash.com/photo-1549931319-a545dcf3bc73'),
('Basmati Rice','Premium 1 kg basmati rice',(SELECT id FROM categories WHERE name='Rice and Grains'),180,165,50,'https://images.unsplash.com/photo-1586201375761-83865001e31c'),
('Wheat Flour','Stone-ground 1 kg atta',(SELECT id FROM categories WHERE name='Rice and Grains'),75,70,65,'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b'),
('Healthy Mix','Roasted nuts and seeds 250 g',(SELECT id FROM categories WHERE name='Snacks'),220,195,30,'https://images.unsplash.com/photo-1599599810769-bcde5a160d32'),
('Potato Chips','Classic salted chips',(SELECT id FROM categories WHERE name='Snacks'),50,45,80,'https://images.unsplash.com/photo-1566478989037-eec170784d0b'),
('Orange Juice','Fresh 1 litre orange juice',(SELECT id FROM categories WHERE name='Beverages'),140,125,45,'https://images.unsplash.com/photo-1600271886742-f049cd451bba'),
('Green Tea','Premium 25 tea bags',(SELECT id FROM categories WHERE name='Beverages'),175,160,30,'https://images.unsplash.com/photo-1556679343-c7306c1976bc'),
('Dish Wash Liquid','Fresh lemon 500 ml',(SELECT id FROM categories WHERE name='Household Essentials'),120,110,40,'https://images.unsplash.com/photo-1583947215259-38e31be8751f'),
('Hand Wash','Gentle cleansing 250 ml',(SELECT id FROM categories WHERE name='Personal Care'),95,85,55,'https://images.unsplash.com/photo-1585238342028-4bbc663cb7a5');
