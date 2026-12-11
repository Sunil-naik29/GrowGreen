-- GrowGreen (pure MySQL) schema
-- Notes:
-- - Buyer-facing APIs must NOT expose sellerId / seller identity.
-- - Keep money in INT paise if you want strict currency math (here: INT rupees for simplicity, same as earlier scaffold).
-- - Uses utf8mb4 for emojis and multilingual text.

CREATE DATABASE IF NOT EXISTS growgreen
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE growgreen;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ----------------------------
-- Users & Seller approval
-- ----------------------------
CREATE TABLE users (
  id CHAR(26) NOT NULL,                 -- ULID/UUID string recommended; app generates
  email VARCHAR(255) NULL UNIQUE,
  phone VARCHAR(32) NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  role ENUM('ADMIN','BUYER','SELLER') NOT NULL DEFAULT 'BUYER',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- Seed: initial admin user
-- Email: admin@growgreen.com
-- Password: Admin123!
-- NOTE: Change this after first login in real deployments.
INSERT IGNORE INTO users (id, email, phone, password_hash, role)
VALUES ('01J0ADMIN00000000000000000', 'admin@growgreen.com', NULL, '$2b$10$G2MWceFwArCEKyvIYCMl/ujKtEGDi2ZKjEr4LkUGCHeJaXb59UHH2', 'ADMIN');

-- Seed: demo approved seller (so catalog has products)
-- Email: seller@growgreen.com
-- Password: Seller123!
INSERT IGNORE INTO users (id, email, phone, password_hash, role)
VALUES ('01J0SELLER000000000000000', 'seller@growgreen.com', NULL, '$2b$10$M414SAbTH626gVfgvl0IQOWPpAh0VPMulbYnogiqMIRxLaiszFD3e', 'SELLER');



-- Seed: 10 demo sellers + 10 demo buyers (for testing)
-- Password for all below accounts: User123!
-- Sellers: seller1..seller10@growgreen.com (APPROVED)
-- Buyers: buyer1..buyer10@growgreen.com
INSERT IGNORE INTO users (id, email, phone, password_hash, role) VALUES
  ('01J0SELLER0000000000000001', 'seller1@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000002', 'seller2@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000003', 'seller3@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000004', 'seller4@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000005', 'seller5@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000006', 'seller6@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000007', 'seller7@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000008', 'seller8@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000009', 'seller9@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0SELLER0000000000000010', 'seller10@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'SELLER'),
  ('01J0BUYER00000000000000001', 'buyer1@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000002', 'buyer2@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000003', 'buyer3@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000004', 'buyer4@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000005', 'buyer5@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000006', 'buyer6@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000007', 'buyer7@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000008', 'buyer8@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000009', 'buyer9@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER'),
  ('01J0BUYER00000000000000010', 'buyer10@growgreen.com', NULL, '$2b$10$GNXfpYzChx2WZyehe3TfYed.mcrbGC94gvLe1E8.ZhqM5IRz2jJa.', 'BUYER');



CREATE TABLE seller_profiles (
  id CHAR(26) NOT NULL,
  user_id CHAR(26) NOT NULL UNIQUE,
  store_name VARCHAR(200) NOT NULL,
  description TEXT NULL,
  address TEXT NULL,
  city VARCHAR(120) NULL,
  gst_or_id VARCHAR(80) NULL,
  bank_info TEXT NULL,
  status ENUM('PENDING','APPROVED','REJECTED','SUSPENDED') NOT NULL DEFAULT 'PENDING',
  rejected_reason TEXT NULL,
  rating_avg DECIMAL(3,2) NOT NULL DEFAULT 0,
  total_sales INT NOT NULL DEFAULT 0,
  is_best_seller TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_seller_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_seller_status (status),
  INDEX idx_seller_best (is_best_seller)
) ENGINE=InnoDB;


INSERT IGNORE INTO seller_profiles (id, user_id, store_name, description, address, city, gst_or_id, bank_info, status)
VALUES (
  '01J0SELLERP000000000000000',
  '01J0SELLER000000000000000',
  'Farmer Green Nursery',
  'Quality saplings & seedlings for farmers (demo seller).',
  'Main Road, Farm Market',
  'Pune',
  NULL,
  NULL,
  'APPROVED'
);


-- ----------------------------
-- Catalog
-- ----------------------------
CREATE TABLE categories (
  id CHAR(26) NOT NULL,
  name VARCHAR(120) NOT NULL UNIQUE,
  slug VARCHAR(140) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- Seed: base categories (optional)
INSERT IGNORE INTO categories (id, name, slug) VALUES
  ('01J0CATSEEDS000000000000000', 'Seeds & Saplings', 'seeds-saplings'),
  ('01J0CATFARM0000000000000000', 'Farmer Favorites', 'farmer-favorites');

CREATE TABLE products (
  id CHAR(26) NOT NULL,
  seller_id CHAR(26) NOT NULL,
  type ENUM('PLANT','PRODUCT') NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NULL,
  price INT NOT NULL,
  stock_qty INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  tags_json JSON NULL,
  plant_info_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_product_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  INDEX idx_products_seller (seller_id),
  INDEX idx_products_name (name),
  FULLTEXT INDEX ftx_products_name_desc (name, description)
) ENGINE=InnoDB;

-- Seed: 10 farmer-related plants (approved seller)
INSERT IGNORE INTO products
  (id, seller_id, type, name, slug, description, price, stock_qty, is_active, tags_json, plant_info_json)
VALUES
  (
    '01J0PROD000000000000000001',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Tomato Seedlings (Hybrid)',
    'tomato-seedlings-hybrid',
    'Healthy hybrid tomato seedlings suitable for farm cultivation.',
    49, 200, 1,
    JSON_ARRAY('tomato','seedlings','farm'),
    NULL
  ),
  (
    '01J0PROD000000000000000002',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Chilli Plant (Hot)',
    'chilli-plant-hot',
    'Hot chilli saplings for open-field farming.',
    39, 180, 1,
    JSON_ARRAY('chilli','spice','sapling'),
    NULL
  ),
  (
    '01J0PROD000000000000000003',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Brinjal Seedlings',
    'brinjal-seedlings',
    'Strong brinjal seedlings with good survival rate.',
    35, 150, 1,
    JSON_ARRAY('brinjal','eggplant','seedlings'),
    NULL
  ),
  (
    '01J0PROD000000000000000004',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Okra (Bhindi) Seedlings',
    'okra-bhindi-seedlings',
    'Okra seedlings for summer cultivation.',
    29, 220, 1,
    JSON_ARRAY('okra','bhindi','seedlings'),
    NULL
  ),
  (
    '01J0PROD000000000000000005',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Banana Sucker (Dwarf)',
    'banana-sucker-dwarf',
    'Dwarf banana sucker for plantation (well rooted).',
    199, 40, 1,
    JSON_ARRAY('banana','plantation','sucker'),
    NULL
  ),
  (
    '01J0PROD000000000000000006',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Sugarcane Setts (Planting Material)',
    'sugarcane-setts',
    'Fresh sugarcane setts for sowing (demo pack).',
    149, 60, 1,
    JSON_ARRAY('sugarcane','setts','farm'),
    NULL
  ),
  (
    '01J0PROD000000000000000007',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Turmeric Rhizomes (Seed)',
    'turmeric-rhizomes-seed',
    'Turmeric seed rhizomes for farming (demo pack).',
    129, 75, 1,
    JSON_ARRAY('turmeric','rhizome','seed'),
    NULL
  ),
  (
    '01J0PROD000000000000000008',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Ginger Rhizomes (Seed)',
    'ginger-rhizomes-seed',
    'Ginger seed rhizomes for sowing (demo pack).',
    139, 70, 1,
    JSON_ARRAY('ginger','rhizome','seed'),
    NULL
  ),
  (
    '01J0PROD000000000000000009',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Mango Sapling (Alphonso)',
    'mango-sapling-alphonso',
    'Grafted Alphonso mango sapling (farm orchard).',
    399, 25, 1,
    JSON_ARRAY('mango','alphonso','sapling'),
    NULL
  ),
  (
    '01J0PROD000000000000000010',
    '01J0SELLERP000000000000000',
    'PLANT',
    'Neem Sapling',
    'neem-sapling',
    'Neem sapling for agroforestry and farm boundaries.',
    99, 80, 1,
    JSON_ARRAY('neem','sapling','agroforestry'),
    NULL
  );

CREATE TABLE product_images (
  id CHAR(26) NOT NULL,
  product_id CHAR(26) NOT NULL,
  url VARCHAR(1000) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product_images_product (product_id)
) ENGINE=InnoDB;

-- Seed: product images (public URLs)
INSERT IGNORE INTO product_images (id, product_id, url, sort_order) VALUES
  ('01J0IMG000000000000000001', '01J0PROD000000000000000001', 'https://images.unsplash.com/photo-1592331547439-9b79d34e5bd5?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000002', '01J0PROD000000000000000002', 'https://images.unsplash.com/photo-1598514982841-4f77c4f1a7a8?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000003', '01J0PROD000000000000000003', 'https://images.unsplash.com/photo-1604909053197-b3f8f58482af?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000004', '01J0PROD000000000000000004', 'https://images.unsplash.com/photo-1582515073490-39981397c445?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000005', '01J0PROD000000000000000005', 'https://images.unsplash.com/photo-1601039641847-7857b994d704?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000006', '01J0PROD000000000000000006', 'https://images.unsplash.com/photo-1599058917212-d750089bc07b?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000007', '01J0PROD000000000000000007', 'https://images.unsplash.com/photo-1604302378586-9c0dc79fba67?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000008', '01J0PROD000000000000000008', 'https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000009', '01J0PROD000000000000000009', 'https://images.unsplash.com/photo-1597916829826-02e5bb4a54e4?auto=format&fit=crop&w=900&q=80', 0),
  ('01J0IMG000000000000000010', '01J0PROD000000000000000010', 'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=900&q=80', 0);

CREATE TABLE product_categories (
  product_id CHAR(26) NOT NULL,
  category_id CHAR(26) NOT NULL,
  PRIMARY KEY (product_id, category_id),
  CONSTRAINT fk_pc_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------
-- Product requests (seller -> admin)
-- ----------------------------
CREATE TABLE IF NOT EXISTS product_requests (
  id CHAR(26) NOT NULL,
  seller_id CHAR(26) NOT NULL,
  name VARCHAR(255) NOT NULL,
  details TEXT NOT NULL,
  qty INT NOT NULL,
  budget INT NULL,
  image_url VARCHAR(1000) NULL,
  status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  rejected_reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_product_requests_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  INDEX idx_product_requests_seller (seller_id),
  INDEX idx_product_requests_status (status),
  INDEX idx_product_requests_created (created_at)
) ENGINE=InnoDB;

-- ----------------------------
-- Cart
-- ----------------------------
CREATE TABLE carts (
  id CHAR(26) NOT NULL,
  buyer_id CHAR(26) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_cart_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE cart_items (
  id CHAR(26) NOT NULL,
  cart_id CHAR(26) NOT NULL,
  product_id CHAR(26) NOT NULL,
  qty INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_cart_product (cart_id, product_id)
) ENGINE=InnoDB;

-- ----------------------------
-- Orders & Payments
-- ----------------------------
CREATE TABLE orders (
  id CHAR(26) NOT NULL,
  buyer_id CHAR(26) NOT NULL,
  status ENUM('CREATED','PAID','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUNDED') NOT NULL DEFAULT 'CREATED',
  payment_status ENUM('UNPAID','PAID','FAILED','REFUNDED') NOT NULL DEFAULT 'UNPAID',
  subtotal_amount INT NOT NULL,
  shipping_amount INT NOT NULL DEFAULT 0,
  total_amount INT NOT NULL,
  shipping_address_json JSON NOT NULL,
  razorpay_order_id VARCHAR(64) NULL,
  razorpay_payment_id VARCHAR(64) NULL,
  razorpay_signature VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_orders_buyer (buyer_id),
  INDEX idx_orders_status (status),
  INDEX idx_orders_payment_status (payment_status)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id CHAR(26) NOT NULL,
  order_id CHAR(26) NOT NULL,
  product_id CHAR(26) NOT NULL,
  seller_id CHAR(26) NOT NULL,
  qty INT NOT NULL,
  price_snapshot INT NOT NULL,
  name_snapshot VARCHAR(255) NOT NULL,
  image_snapshot VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  INDEX idx_order_items_order (order_id),
  INDEX idx_order_items_seller (seller_id)
) ENGINE=InnoDB;

CREATE TABLE payment_events (
  id CHAR(26) NOT NULL,
  order_id CHAR(26) NOT NULL,
  provider VARCHAR(30) NOT NULL,
  event_type VARCHAR(60) NOT NULL,
  payload_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_payment_events_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  INDEX idx_payment_events_order (order_id)
) ENGINE=InnoDB;

-- ----------------------------
-- Reviews & rating
-- ----------------------------
CREATE TABLE reviews (
  id CHAR(26) NOT NULL,
  buyer_id CHAR(26) NOT NULL,
  product_id CHAR(26) NOT NULL,
  rating INT NOT NULL,
  comment TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_reviews_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uq_review_buyer_product (buyer_id, product_id),
  INDEX idx_reviews_product (product_id)
) ENGINE=InnoDB;

-- ----------------------------
-- Blogs / content
-- ----------------------------
CREATE TABLE blog_posts (
  id CHAR(26) NOT NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  excerpt TEXT NULL,
  content_md LONGTEXT NOT NULL,
  cover_image VARCHAR(1000) NULL,
  tags_json JSON NULL,
  status ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_blog_status (status)
) ENGINE=InnoDB;

-- ----------------------------
-- Customer care tickets
-- ----------------------------
CREATE TABLE tickets (
  id CHAR(26) NOT NULL,
  user_id CHAR(26) NOT NULL,
  order_id CHAR(26) NULL,
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('OPEN','IN_PROGRESS','RESOLVED','CLOSED') NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_tickets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_tickets_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  INDEX idx_tickets_user (user_id),
  INDEX idx_tickets_order (order_id),
  INDEX idx_tickets_status (status)
) ENGINE=InnoDB;

-- ----------------------------
-- Activity logs
-- ----------------------------
CREATE TABLE activity_logs (
  id CHAR(26) NOT NULL,
  actor_id CHAR(26) NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id CHAR(26) NULL,
  ip VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  meta_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_activity_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_activity_actor (actor_id),
  INDEX idx_activity_entity (entity_type, entity_id)
) ENGINE=InnoDB;

-- ----------------------------
-- Seed data (optional)
-- ----------------------------
-- Password for ALL seeded users: Password123!
-- bcrypt hash (cost=10): $2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku

INSERT INTO users (id, email, phone, password_hash, role) VALUES
  ('01KR68J5A76KYRX94771KF557M','admin@growgreen.test','9000000000','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','ADMIN'),
  ('01KR68J5AAVH3QA5WJ5MDWS5XQ','seller1@growgreen.test','9000000001','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','SELLER'),
  ('01KR68J5AA0B94H9HKP5876PCW','seller2@growgreen.test','9000000002','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','SELLER'),
  ('01KR68J5AAEKGW54K619B05J17','seller3@growgreen.test','9000000003','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','SELLER'),
  ('01KR68J5ABA8G7VR716M8S4NSF','buyer1@growgreen.test','9000000011','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','BUYER'),
  ('01KR68J5ABDY760JG7S25S32ZN','buyer2@growgreen.test','9000000012','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','BUYER'),
  ('01KR68J5ABRFDX22RRMP33907W','buyer3@growgreen.test','9000000013','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','BUYER'),
  ('01KR68J5AB003P3DXRTM5MW25N','buyer4@growgreen.test','9000000014','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','BUYER'),
  ('01KR68J5ABR6DTW0MR8BMTN1RR','buyer5@growgreen.test','9000000015','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','BUYER'),
  ('01KR68J5ABCA26GJZTD3AQC24X','buyer6@growgreen.test','9000000016','$2b$10$UMAeQVkEdSb6yK0QiQ2onuCsie0WINLcr./QHsjuayBIOR1jDhOku','BUYER');

INSERT INTO seller_profiles (id, user_id, store_name, city, address, gst_or_id, bank_info, status, is_best_seller) VALUES
  ('01KR68J5AB7BY1F02PMB9BTTP3','01KR68J5AAVH3QA5WJ5MDWS5XQ','GreenLeaf Nursery','Bengaluru','HSR Layout, Bengaluru',NULL,NULL,'APPROVED',1),
  ('01KR68J5ACJZBSHAN1YD58NK47','01KR68J5AA0B94H9HKP5876PCW','Urban Plants Co','Hyderabad','Gachibowli, Hyderabad',NULL,NULL,'APPROVED',0),
  ('01KR68J5ACJTQEBZFJB36DX6GC','01KR68J5AAEKGW54K619B05J17','Soil & Seed Store','Chennai','Velachery, Chennai',NULL,NULL,'APPROVED',0);

INSERT INTO products (
  id, seller_id, type, name, slug, description, price, stock_qty, is_active, tags_json, plant_info_json
) VALUES
  ('01KR68J5AC1K0YPNVJ5W9B1Z11','01KR68J5AB7BY1F02PMB9BTTP3','PLANT','Aloe Vera Plant','aloe-vera-plant','Easy-care succulent, great for indoors.',199,50,1,'[\"indoor\",\"succulent\"]','{\"sunlight\":\"medium\",\"water\":\"weekly\"}'),
  ('01KR68J5AC6ZZBFD9WGJ61XFBW','01KR68J5AB7BY1F02PMB9BTTP3','PLANT','Snake Plant','snake-plant','Air-purifying hardy plant.',299,40,1,'[\"indoor\",\"air-purifying\"]','{\"sunlight\":\"low\",\"water\":\"biweekly\"}'),
  ('01KR68J5AC3B33QJFCYFHZH8D4','01KR68J5ACJZBSHAN1YD58NK47','PLANT','Money Plant','money-plant','Fast-growing vine, perfect for beginners.',149,80,1,'[\"indoor\",\"vine\"]','{\"sunlight\":\"medium\",\"water\":\"weekly\"}'),
  ('01KR68J5ACEWTPCX9QRRYF056D','01KR68J5ACJZBSHAN1YD58NK47','PLANT','Tulsi (Holy Basil)','tulsi-holy-basil','Aromatic medicinal herb plant.',129,60,1,'[\"herb\",\"outdoor\"]','{\"sunlight\":\"high\",\"water\":\"3x-week\"}'),
  ('01KR68J5AC25X0V42WJXTVASFS','01KR68J5ACJTQEBZFJB36DX6GC','PRODUCT','Organic Compost 5kg','organic-compost-5kg','Improves soil health and plant growth.',399,100,1,'[\"fertilizer\",\"organic\"]',NULL),
  ('01KR68J5ACDVTT23MKDT9S61Z1','01KR68J5ACJTQEBZFJB36DX6GC','PRODUCT','Vermicompost 2kg','vermicompost-2kg','Natural nutrient-rich compost.',249,120,1,'[\"fertilizer\",\"organic\"]',NULL),
  ('01KR68J5AC245QSKFAYZG9GQAW','01KR68J5ACJTQEBZFJB36DX6GC','PRODUCT','NPK Fertilizer 1kg','npk-fertilizer-1kg','Balanced NPK fertilizer for flowering plants.',199,200,1,'[\"fertilizer\"]',NULL),
  ('01KR68J5ACZ2E6RBTZ9XR610MJ','01KR68J5ACJTQEBZFJB36DX6GC','PRODUCT','Seaweed Extract 500ml','seaweed-extract-500ml','Boosts growth and root development.',299,75,1,'[\"fertilizer\",\"liquid\"]',NULL),
  ('01KR68J5ACR95SR50XJKRVPWWV','01KR68J5AB7BY1F02PMB9BTTP3','PRODUCT','Cocopeat Brick','cocopeat-brick','Great for water retention and aeration.',99,300,1,'[\"soil\",\"addon\"]',NULL),
  ('01KR68J5ACS5R0SJ9MMA3RZ91D','01KR68J5AB7BY1F02PMB9BTTP3','PRODUCT','Potting Soil Mix 10kg','potting-soil-mix-10kg','Ready-to-use potting mix for most plants.',499,90,1,'[\"soil\"]',NULL);

INSERT INTO product_images (id, product_id, url, sort_order) VALUES
  ('01KR69F0JJFWFB268CRTW6XAT0','01KR68J5AC1K0YPNVJ5W9B1Z11','https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JNR1FHDZW1VPQ1N2AM','01KR68J5AC6ZZBFD9WGJ61XFBW','https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JNZ1VVZPMXB9G6AJQY','01KR68J5AC3B33QJFCYFHZH8D4','https://images.unsplash.com/photo-1524594150409-7a38c5f5a33b?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JPBXSXT220E231VR3X','01KR68J5ACEWTPCX9QRRYF056D','https://images.unsplash.com/photo-1524594150409-7a38c5f5a33b?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JPEFCF520ZQY36TA0K','01KR68J5AC25X0V42WJXTVASFS','https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JP0BB8Q1B56JAH1TSV','01KR68J5ACDVTT23MKDT9S61Z1','https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JPR8JCAXTPNDCP8VRS','01KR68J5AC245QSKFAYZG9GQAW','https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JPS90MAJXTARP01K1N','01KR68J5ACZ2E6RBTZ9XR610MJ','https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JPJQE6VVWF42EYSR2R','01KR68J5ACR95SR50XJKRVPWWV','https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',0),
  ('01KR69F0JP0YMN8P2NXYQD715C','01KR68J5ACS5R0SJ9MMA3RZ91D','https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',0);
