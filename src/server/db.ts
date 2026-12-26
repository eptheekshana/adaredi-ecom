import fs from "node:fs/promises";
import path from "node:path";
import mysql, { type Pool, type PoolConnection, type RowDataPacket } from "mysql2/promise";
import {
  EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID,
  EXTRA_PILLOWCASE_SLUG,
  FULLY_COTTON_EXTRA_PILLOWCASE_PRICE,
  normalizeEnabledPaymentMethods,
  normalizePaymentMethodOrder,
} from "@/lib/commerce";
import { createSeedData } from "@/server/seed";
import type {
  BedSize,
  Collection,
  ContactInquiry,
  FabricTier,
  NewsletterSubscriber,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductVariant,
  PromoCode,
  Review,
  SheetStyle,
  StoreData,
  User,
  UserRole,
} from "@/server/types";

declare global {
  // eslint-disable-next-line no-var
  var __adarediMysqlPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __adarediMysqlInitPromise: Promise<void> | undefined;
}

function getDatabaseUrl(): string | null {
  // Allow isolated file-based E2E tests via ADAREDI_DB_PATH
  if (process.env.ADAREDI_DB_PATH) {
    return null;
  }
  const url = (process.env.DATABASE_URL || "").trim();
  return url.length > 0 && url.startsWith("mysql") ? url : null;
}

export function getDatabaseMode(): "mysql" | "local-json" {
  return getDatabaseUrl() ? "mysql" : "local-json";
}

function getMysqlPool(): Pool {
  if (!globalThis.__adarediMysqlPool) {
    const uri = getDatabaseUrl();
    if (!uri) {
      throw new Error("MySQL DATABASE_URL is not configured.");
    }
    const isLocalHost =
      uri.includes("localhost") || uri.includes("127.0.0.1");

    globalThis.__adarediMysqlPool = mysql.createPool({
      uri,
      ...(isLocalHost
        ? {}
        : {
            ssl: {
              minVersion: "TLSv1.2",
              rejectUnauthorized: true,
            },
          }),
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 2,
      idleTimeout: 30_000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10_000,
      queueLimit: 0,
      connectTimeout: 10_000,
    });
  }
  return globalThis.__adarediMysqlPool;
}

function toMysqlDateTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().slice(0, 23).replace("T", " ");
}

function fromMysqlDateTime(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  const str = String(val);
  // MySQL DATETIME strings without timezone are stored in UTC
  const normalized = str.includes("T") ? str : `${str.replace(" ", "T")}Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function parseJsonArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function createMysqlTables(pool: Pool): Promise<void> {
  // All tables are prefixed with `adaredi_` so existing tables in shared databases
  // (e.g., Encrypz Users/Folders/EncryptedFiles) are never touched.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_collections (
      id VARCHAR(100) PRIMARY KEY,
      slug VARCHAR(150) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      subtitle VARCHAR(500) NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      image VARCHAR(500) NOT NULL DEFAULT '',
      accent_color VARCHAR(32) NOT NULL DEFAULT '#5F7161',
      sort_order INT NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_products (
      id VARCHAR(100) PRIMARY KEY,
      slug VARCHAR(200) NOT NULL UNIQUE,
      name VARCHAR(300) NOT NULL,
      subtitle VARCHAR(500) NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      collection_slug VARCHAR(150) NOT NULL,
      fabric_tier VARCHAR(32) NOT NULL,
      is_accessory TINYINT(1) NOT NULL DEFAULT 0,
      fabric VARCHAR(120) NOT NULL DEFAULT 'Twill Cotton',
      thread_count INT NOT NULL DEFAULT 260,
      weave VARCHAR(120) NOT NULL DEFAULT '',
      color_name VARCHAR(150) NOT NULL DEFAULT '',
      color_hex VARCHAR(32) NOT NULL DEFAULT '#5F7161',
      images JSON NOT NULL,
      whats_included JSON NOT NULL,
      care_instructions JSON NOT NULL,
      badges JSON NOT NULL,
      featured TINYINT(1) NOT NULL DEFAULT 0,
      bestseller TINYINT(1) NOT NULL DEFAULT 0,
      rating DECIMAL(3,2) NOT NULL DEFAULT 5.00,
      review_count INT NOT NULL DEFAULT 0,
      sort_order INT NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_adaredi_products_col (collection_slug),
      INDEX idx_adaredi_products_tier (fabric_tier),
      CONSTRAINT fk_adaredi_products_collection
        FOREIGN KEY (collection_slug) REFERENCES adaredi_collections(slug)
        ON UPDATE CASCADE ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_product_variants (
      id VARCHAR(150) PRIMARY KEY,
      product_id VARCHAR(100) NOT NULL,
      size VARCHAR(50) NOT NULL,
      sheet_style VARCHAR(50) NOT NULL DEFAULT 'Flat Set',
      bed_size VARCHAR(100) NULL,
      sheet_size VARCHAR(100) NULL,
      sku VARCHAR(120) NOT NULL UNIQUE,
      dimensions VARCHAR(300) NOT NULL DEFAULT '',
      price INT NOT NULL,
      compare_at_price INT NULL,
      stock INT NOT NULL DEFAULT 0,
      sort_order INT NOT NULL DEFAULT 0,
      INDEX idx_adaredi_variants_prod (product_id),
      CONSTRAINT fk_adaredi_variants_product
        FOREIGN KEY (product_id) REFERENCES adaredi_products(id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_users (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(60) NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'customer',
      password_hash VARCHAR(255) NOT NULL,
      password_salt VARCHAR(255) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_promo_codes (
      code VARCHAR(80) PRIMARY KEY,
      description VARCHAR(300) NOT NULL DEFAULT '',
      discount_type VARCHAR(32) NOT NULL,
      value INT NOT NULL DEFAULT 0,
      min_subtotal INT NOT NULL DEFAULT 0,
      active TINYINT(1) NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_orders (
      id VARCHAR(100) PRIMARY KEY,
      order_number VARCHAR(100) NOT NULL UNIQUE,
      user_id VARCHAR(100) NULL,
      customer_name VARCHAR(200) NOT NULL,
      customer_email VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(60) NOT NULL,
      address_line1 VARCHAR(300) NOT NULL,
      address_line2 VARCHAR(300) NULL,
      city VARCHAR(120) NOT NULL,
      district VARCHAR(120) NOT NULL,
      postal_code VARCHAR(40) NULL,
      notes TEXT NULL,
      payment_method VARCHAR(40) NOT NULL,
      payment_reference VARCHAR(200) NULL,
      promo_code VARCHAR(80) NULL,
      subtotal INT NOT NULL DEFAULT 0,
      discount_amount INT NOT NULL DEFAULT 0,
      shipping_fee INT NOT NULL DEFAULT 0,
      total INT NOT NULL DEFAULT 0,
      status VARCHAR(40) NOT NULL DEFAULT 'pending',
      tracking_note TEXT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_adaredi_orders_user (user_id),
      INDEX idx_adaredi_orders_email (customer_email),
      INDEX idx_adaredi_orders_created (created_at),
      CONSTRAINT fk_adaredi_orders_user
        FOREIGN KEY (user_id) REFERENCES adaredi_users(id)
        ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_order_items (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      order_id VARCHAR(100) NOT NULL,
      product_id VARCHAR(100) NOT NULL,
      product_slug VARCHAR(200) NOT NULL,
      product_name VARCHAR(300) NOT NULL,
      image VARCHAR(500) NOT NULL DEFAULT '',
      variant_id VARCHAR(150) NOT NULL,
      size VARCHAR(50) NOT NULL,
      sheet_style VARCHAR(50) NULL,
      sku VARCHAR(120) NOT NULL,
      unit_price INT NOT NULL,
      quantity INT NOT NULL,
      line_total INT NOT NULL,
      INDEX idx_adaredi_order_items_order (order_id),
      CONSTRAINT fk_adaredi_order_items_order
        FOREIGN KEY (order_id) REFERENCES adaredi_orders(id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_reviews (
      id VARCHAR(100) PRIMARY KEY,
      product_id VARCHAR(100) NOT NULL,
      product_slug VARCHAR(200) NOT NULL,
      author_name VARCHAR(200) NOT NULL,
      location VARCHAR(150) NOT NULL DEFAULT '',
      rating INT NOT NULL,
      title VARCHAR(300) NOT NULL,
      comment TEXT NOT NULL,
      verified_purchase TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_adaredi_reviews_prod (product_id),
      CONSTRAINT fk_adaredi_reviews_product
        FOREIGN KEY (product_id) REFERENCES adaredi_products(id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_contact_inquiries (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(60) NOT NULL DEFAULT '',
      subject VARCHAR(300) NOT NULL,
      message TEXT NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'new',
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_newsletter_subscribers (
      email VARCHAR(255) PRIMARY KEY,
      subscribed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS adaredi_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value JSON NOT NULL,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

function ensureExtraPillowcaseVariants(products: Product[]): void {
  const epc = products.find((p) => p.slug === EXTRA_PILLOWCASE_SLUG);
  if (!epc) return;
  const hasFullyCottonVariant = epc.variants.some(
    (v) => v.id === EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID
  );
  if (!hasFullyCottonVariant) {
    epc.variants.push({
      id: EXTRA_PILLOWCASE_FULLY_COTTON_VARIANT_ID,
      size: "Standard",
      sheetStyle: "Each",
      bedSize: "100% Fully Cotton",
      sheetSize: '18 x 27"',
      sku: "ADR-EPC-FC-EA",
      dimensions:
        '100% Fully Cotton Envelope Pillow Case (18" × 27") • Sold Individually',
      price: FULLY_COTTON_EXTRA_PILLOWCASE_PRICE,
      stock: 150,
    });
  }
}

async function queryRelationalStore(db: Pool | PoolConnection): Promise<StoreData> {
  const [
    [colRows],
    [prodRows],
    [varRows],
    [userRows],
    [promoRows],
    [orderRows],
    [orderItemRows],
    [revRows],
    [inqRows],
    [subRows],
    [settingRows],
  ] = await Promise.all([
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_collections ORDER BY sort_order ASC, id ASC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_products ORDER BY sort_order ASC, created_at DESC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_product_variants ORDER BY product_id ASC, sort_order ASC, id ASC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_users ORDER BY created_at ASC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_promo_codes ORDER BY code ASC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_orders ORDER BY created_at DESC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_order_items ORDER BY id ASC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_reviews ORDER BY created_at DESC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_contact_inquiries ORDER BY created_at DESC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_newsletter_subscribers ORDER BY subscribed_at DESC"),
    db.query<RowDataPacket[]>("SELECT * FROM adaredi_settings"),
  ]);

  const variantsByProduct = new Map<string, ProductVariant[]>();
  for (const row of varRows) {
    const pid = String(row.product_id);
    const list = variantsByProduct.get(pid) ?? [];
    list.push({
      id: String(row.id),
      size: String(row.size) as BedSize,
      sheetStyle: String(row.sheet_style) as SheetStyle,
      ...(row.bed_size ? { bedSize: String(row.bed_size) } : {}),
      ...(row.sheet_size ? { sheetSize: String(row.sheet_size) } : {}),
      sku: String(row.sku),
      dimensions: String(row.dimensions),
      price: Number(row.price),
      ...(row.compare_at_price !== null && row.compare_at_price !== undefined
        ? { compareAtPrice: Number(row.compare_at_price) }
        : {}),
      stock: Number(row.stock),
    });
    variantsByProduct.set(pid, list);
  }

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of orderItemRows) {
    const oid = String(row.order_id);
    const list = itemsByOrder.get(oid) ?? [];
    list.push({
      productId: String(row.product_id),
      productSlug: String(row.product_slug),
      productName: String(row.product_name),
      image: String(row.image),
      variantId: String(row.variant_id),
      size: String(row.size) as BedSize,
      ...(row.sheet_style ? { sheetStyle: String(row.sheet_style) as SheetStyle } : {}),
      sku: String(row.sku),
      unitPrice: Number(row.unit_price),
      quantity: Number(row.quantity),
      lineTotal: Number(row.line_total),
    });
    itemsByOrder.set(oid, list);
  }

  const collections: Collection[] = colRows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    subtitle: String(r.subtitle),
    description: String(r.description),
    image: String(r.image),
    accentColor: String(r.accent_color),
  }));

  const products: Product[] = prodRows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    subtitle: String(r.subtitle),
    description: String(r.description),
    collectionSlug: String(r.collection_slug),
    fabricTier: String(r.fabric_tier) as FabricTier,
    ...(Number(r.is_accessory) === 1 ? { isAccessory: true } : {}),
    fabric: String(r.fabric),
    threadCount: Number(r.thread_count),
    weave: String(r.weave),
    colorName: String(r.color_name),
    colorHex: String(r.color_hex),
    images: parseJsonArray(r.images),
    variants: variantsByProduct.get(String(r.id)) ?? [],
    whatsIncluded: parseJsonArray(r.whats_included),
    careInstructions: parseJsonArray(r.care_instructions),
    badges: parseJsonArray(r.badges),
    featured: Number(r.featured) === 1,
    bestseller: Number(r.bestseller) === 1,
    rating: Number(r.rating),
    reviewCount: Number(r.review_count),
    createdAt: fromMysqlDateTime(r.created_at),
  }));

  const users: User[] = userRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    ...(r.phone ? { phone: String(r.phone) } : {}),
    role: String(r.role) as UserRole,
    passwordHash: String(r.password_hash),
    passwordSalt: String(r.password_salt),
    createdAt: fromMysqlDateTime(r.created_at),
  }));

  const promoCodes: PromoCode[] = promoRows.map((r) => ({
    code: String(r.code),
    description: String(r.description),
    discountType: String(r.discount_type) as PromoCode["discountType"],
    value: Number(r.value),
    minSubtotal: Number(r.min_subtotal),
    active: Number(r.active) === 1,
  }));

  const orders: Order[] = orderRows.map((r) => ({
    id: String(r.id),
    orderNumber: String(r.order_number),
    ...(r.user_id ? { userId: String(r.user_id) } : {}),
    items: itemsByOrder.get(String(r.id)) ?? [],
    shippingAddress: {
      fullName: String(r.customer_name),
      email: String(r.customer_email),
      phone: String(r.customer_phone),
      addressLine1: String(r.address_line1),
      ...(r.address_line2 ? { addressLine2: String(r.address_line2) } : {}),
      city: String(r.city),
      district: String(r.district),
      ...(r.postal_code ? { postalCode: String(r.postal_code) } : {}),
      ...(r.notes ? { notes: String(r.notes) } : {}),
    },
    paymentMethod: String(r.payment_method) as PaymentMethod,
    ...(r.payment_reference ? { paymentReference: String(r.payment_reference) } : {}),
    ...(r.promo_code ? { promoCode: String(r.promo_code) } : {}),
    subtotal: Number(r.subtotal),
    discountAmount: Number(r.discount_amount),
    shippingFee: Number(r.shipping_fee),
    total: Number(r.total),
    status: String(r.status) as OrderStatus,
    ...(r.tracking_note ? { trackingNote: String(r.tracking_note) } : {}),
    createdAt: fromMysqlDateTime(r.created_at),
    updatedAt: fromMysqlDateTime(r.updated_at),
  }));

  const reviews: Review[] = revRows.map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    productSlug: String(r.product_slug),
    authorName: String(r.author_name),
    location: String(r.location),
    rating: Number(r.rating),
    title: String(r.title),
    comment: String(r.comment),
    verifiedPurchase: Number(r.verified_purchase) === 1,
    createdAt: fromMysqlDateTime(r.created_at),
  }));

  const inquiries: ContactInquiry[] = inqRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone),
    subject: String(r.subject),
    message: String(r.message),
    status: String(r.status) as "new" | "read",
    createdAt: fromMysqlDateTime(r.created_at),
  }));

  const subscribers: NewsletterSubscriber[] = subRows.map((r) => ({
    email: String(r.email),
    subscribedAt: fromMysqlDateTime(r.subscribed_at),
  }));

  const paymentSettingRow = settingRows.find(
    (r) => String(r.setting_key) === "enabled_payment_methods"
  );
  const paymentOrderRow = settingRows.find(
    (r) => String(r.setting_key) === "payment_method_order"
  );
  const rawPaymentMethods = paymentSettingRow
    ? parseJsonArray(paymentSettingRow.setting_value)
    : undefined;
  const rawPaymentOrder = paymentOrderRow
    ? parseJsonArray(paymentOrderRow.setting_value)
    : undefined;
  const paymentMethodOrder = normalizePaymentMethodOrder(rawPaymentOrder);

  ensureExtraPillowcaseVariants(products);

  return {
    collections,
    products,
    reviews,
    promoCodes,
    users,
    orders,
    inquiries,
    subscribers,
    settings: {
      paymentMethodOrder,
      enabledPaymentMethods: normalizeEnabledPaymentMethods(
        rawPaymentMethods,
        paymentMethodOrder
      ),
    },
  };
}

async function writeRelationalStore(
  conn: PoolConnection,
  data: StoreData
): Promise<void> {
  // 1. Collections
  for (let i = 0; i < data.collections.length; i++) {
    const c = data.collections[i];
    await conn.query(
      `INSERT INTO adaredi_collections
         (id, slug, name, subtitle, description, image, accent_color, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         slug = VALUES(slug), name = VALUES(name), subtitle = VALUES(subtitle),
         description = VALUES(description), image = VALUES(image),
         accent_color = VALUES(accent_color), sort_order = VALUES(sort_order)`,
      [c.id, c.slug, c.name, c.subtitle, c.description, c.image, c.accentColor, i]
    );
  }

  // 2. Products & variants
  const productIds = data.products.map((p) => p.id);
  for (let i = 0; i < data.products.length; i++) {
    const p = data.products[i];
    await conn.query(
      `INSERT INTO adaredi_products (
         id, slug, name, subtitle, description, collection_slug, fabric_tier, is_accessory,
         fabric, thread_count, weave, color_name, color_hex, images, whats_included,
         care_instructions, badges, featured, bestseller, rating, review_count, sort_order, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         slug = VALUES(slug), name = VALUES(name), subtitle = VALUES(subtitle),
         description = VALUES(description), collection_slug = VALUES(collection_slug),
         fabric_tier = VALUES(fabric_tier), is_accessory = VALUES(is_accessory),
         fabric = VALUES(fabric), thread_count = VALUES(thread_count), weave = VALUES(weave),
         color_name = VALUES(color_name), color_hex = VALUES(color_hex), images = VALUES(images),
         whats_included = VALUES(whats_included), care_instructions = VALUES(care_instructions),
         badges = VALUES(badges), featured = VALUES(featured), bestseller = VALUES(bestseller),
         rating = VALUES(rating), review_count = VALUES(review_count), sort_order = VALUES(sort_order)`,
      [
        p.id,
        p.slug,
        p.name,
        p.subtitle,
        p.description,
        p.collectionSlug,
        p.fabricTier,
        p.isAccessory ? 1 : 0,
        p.fabric,
        p.threadCount,
        p.weave,
        p.colorName,
        p.colorHex,
        JSON.stringify(p.images),
        JSON.stringify(p.whatsIncluded),
        JSON.stringify(p.careInstructions),
        JSON.stringify(p.badges),
        p.featured ? 1 : 0,
        p.bestseller ? 1 : 0,
        p.rating,
        p.reviewCount,
        i,
        toMysqlDateTime(p.createdAt),
      ]
    );

    const variantIds = p.variants.map((v) => v.id);
    if (p.variants.length > 0) {
      const placeholders = p.variants
        .map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .join(", ");
      const values: unknown[] = [];
      p.variants.forEach((v, j) => {
        values.push(
          v.id,
          p.id,
          v.size,
          v.sheetStyle,
          v.bedSize ?? null,
          v.sheetSize ?? null,
          v.sku,
          v.dimensions,
          v.price,
          v.compareAtPrice ?? null,
          v.stock,
          j
        );
      });
      await conn.query(
        `INSERT INTO adaredi_product_variants (
           id, product_id, size, sheet_style, bed_size, sheet_size, sku, dimensions,
           price, compare_at_price, stock, sort_order
         ) VALUES ${placeholders}
         ON DUPLICATE KEY UPDATE
           size = VALUES(size), sheet_style = VALUES(sheet_style),
           bed_size = VALUES(bed_size), sheet_size = VALUES(sheet_size),
           sku = VALUES(sku), dimensions = VALUES(dimensions),
           price = VALUES(price), compare_at_price = VALUES(compare_at_price),
           stock = VALUES(stock), sort_order = VALUES(sort_order)`,
        values
      );
    }

    if (variantIds.length > 0) {
      const marks = variantIds.map(() => "?").join(", ");
      await conn.query(
        `DELETE FROM adaredi_product_variants WHERE product_id = ? AND id NOT IN (${marks})`,
        [p.id, ...variantIds]
      );
    } else {
      await conn.query(
        "DELETE FROM adaredi_product_variants WHERE product_id = ?",
        [p.id]
      );
    }
  }

  if (productIds.length > 0) {
    const marks = productIds.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM adaredi_products WHERE id NOT IN (${marks})`,
      productIds
    );
  }

  // 3. Users
  for (const u of data.users) {
    await conn.query(
      `INSERT INTO adaredi_users
         (id, name, email, phone, role, password_hash, password_salt, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), email = VALUES(email), phone = VALUES(phone),
         role = VALUES(role), password_hash = VALUES(password_hash),
         password_salt = VALUES(password_salt)`,
      [
        u.id,
        u.name,
        u.email,
        u.phone ?? null,
        u.role,
        u.passwordHash,
        u.passwordSalt,
        toMysqlDateTime(u.createdAt),
      ]
    );
  }

  // 4. Promo codes
  const promoCodes = data.promoCodes.map((pr) => pr.code);
  for (const pr of data.promoCodes) {
    await conn.query(
      `INSERT INTO adaredi_promo_codes
         (code, description, discount_type, value, min_subtotal, active)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         description = VALUES(description), discount_type = VALUES(discount_type),
         value = VALUES(value), min_subtotal = VALUES(min_subtotal),
         active = VALUES(active)`,
      [
        pr.code,
        pr.description,
        pr.discountType,
        pr.value,
        pr.minSubtotal,
        pr.active ? 1 : 0,
      ]
    );
  }
  if (promoCodes.length > 0) {
    const marks = promoCodes.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM adaredi_promo_codes WHERE code NOT IN (${marks})`,
      promoCodes
    );
  } else {
    await conn.query("DELETE FROM adaredi_promo_codes");
  }

  // 5. Orders & order items
  for (const o of data.orders) {
    const a = o.shippingAddress;
    await conn.query(
      `INSERT INTO adaredi_orders (
         id, order_number, user_id, customer_name, customer_email, customer_phone,
         address_line1, address_line2, city, district, postal_code, notes,
         payment_method, payment_reference, promo_code, subtotal, discount_amount,
         shipping_fee, total, status, tracking_note, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         user_id = VALUES(user_id), customer_name = VALUES(customer_name),
         customer_email = VALUES(customer_email), customer_phone = VALUES(customer_phone),
         address_line1 = VALUES(address_line1), address_line2 = VALUES(address_line2),
         city = VALUES(city), district = VALUES(district), postal_code = VALUES(postal_code),
         notes = VALUES(notes), payment_method = VALUES(payment_method),
         payment_reference = VALUES(payment_reference), promo_code = VALUES(promo_code),
         subtotal = VALUES(subtotal), discount_amount = VALUES(discount_amount),
         shipping_fee = VALUES(shipping_fee), total = VALUES(total),
         status = VALUES(status), tracking_note = VALUES(tracking_note),
         updated_at = VALUES(updated_at)`,
      [
        o.id,
        o.orderNumber,
        o.userId ?? null,
        a.fullName,
        a.email,
        a.phone,
        a.addressLine1,
        a.addressLine2 ?? null,
        a.city,
        a.district,
        a.postalCode ?? null,
        a.notes ?? null,
        o.paymentMethod,
        o.paymentReference ?? null,
        o.promoCode ?? null,
        o.subtotal,
        o.discountAmount,
        o.shippingFee,
        o.total,
        o.status,
        o.trackingNote ?? null,
        toMysqlDateTime(o.createdAt),
        toMysqlDateTime(o.updatedAt),
      ]
    );

    await conn.query("DELETE FROM adaredi_order_items WHERE order_id = ?", [o.id]);
    for (const item of o.items) {
      await conn.query(
        `INSERT INTO adaredi_order_items (
           order_id, product_id, product_slug, product_name, image, variant_id,
           size, sheet_style, sku, unit_price, quantity, line_total
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          o.id,
          item.productId,
          item.productSlug,
          item.productName,
          item.image,
          item.variantId,
          item.size,
          item.sheetStyle ?? null,
          item.sku,
          item.unitPrice,
          item.quantity,
          item.lineTotal,
        ]
      );
    }
  }

  // 6. Reviews
  const reviewIds = data.reviews.map((r) => r.id);
  for (const r of data.reviews) {
    await conn.query(
      `INSERT INTO adaredi_reviews (
         id, product_id, product_slug, author_name, location, rating, title,
         comment, verified_purchase, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         rating = VALUES(rating), title = VALUES(title),
         comment = VALUES(comment), verified_purchase = VALUES(verified_purchase)`,
      [
        r.id,
        r.productId,
        r.productSlug,
        r.authorName,
        r.location,
        r.rating,
        r.title,
        r.comment,
        r.verifiedPurchase ? 1 : 0,
        toMysqlDateTime(r.createdAt),
      ]
    );
  }
  if (reviewIds.length > 0) {
    const marks = reviewIds.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM adaredi_reviews WHERE id NOT IN (${marks})`,
      reviewIds
    );
  } else {
    await conn.query("DELETE FROM adaredi_reviews");
  }

  // 7. Contact inquiries
  const inquiryIds = data.inquiries.map((inq) => inq.id);
  for (const inq of data.inquiries) {
    await conn.query(
      `INSERT INTO adaredi_contact_inquiries
         (id, name, email, phone, subject, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [
        inq.id,
        inq.name,
        inq.email,
        inq.phone,
        inq.subject,
        inq.message,
        inq.status,
        toMysqlDateTime(inq.createdAt),
      ]
    );
  }
  if (inquiryIds.length > 0) {
    const marks = inquiryIds.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM adaredi_contact_inquiries WHERE id NOT IN (${marks})`,
      inquiryIds
    );
  } else {
    await conn.query("DELETE FROM adaredi_contact_inquiries");
  }

  // 8. Newsletter subscribers
  const subscriberEmails = data.subscribers.map((s) => s.email);
  for (const s of data.subscribers) {
    await conn.query(
      `INSERT IGNORE INTO adaredi_newsletter_subscribers (email, subscribed_at)
       VALUES (?, ?)`,
      [s.email, toMysqlDateTime(s.subscribedAt)]
    );
  }
  if (subscriberEmails.length > 0) {
    const marks = subscriberEmails.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM adaredi_newsletter_subscribers WHERE email NOT IN (${marks})`,
      subscriberEmails
    );
  } else {
    await conn.query("DELETE FROM adaredi_newsletter_subscribers");
  }

  // 9. Store settings
  const normalizedOrder = normalizePaymentMethodOrder(
    data.settings?.paymentMethodOrder
  );
  const normalizedMethods = normalizeEnabledPaymentMethods(
    data.settings?.enabledPaymentMethods,
    normalizedOrder
  );
  const nowDt = toMysqlDateTime();
  await conn.query(
    `INSERT INTO adaredi_settings (setting_key, setting_value, updated_at)
     VALUES ('enabled_payment_methods', ?, ?), ('payment_method_order', ?, ?)
     ON DUPLICATE KEY UPDATE
       setting_value = VALUES(setting_value),
       updated_at = VALUES(updated_at)`,
    [
      JSON.stringify(normalizedMethods),
      nowDt,
      JSON.stringify(normalizedOrder),
      nowDt,
    ]
  );

  // Prune removed collections after products are updated/deleted
  const collectionIds = data.collections.map((c) => c.id);
  if (collectionIds.length > 0) {
    const marks = collectionIds.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM adaredi_collections WHERE id NOT IN (${marks})`,
      collectionIds
    );
  }
}

async function ensureMysqlSchemaAndSeed(): Promise<void> {
  if (!globalThis.__adarediMysqlInitPromise) {
    globalThis.__adarediMysqlInitPromise = (async () => {
      const pool = getMysqlPool();
      await createMysqlTables(pool);
      const [rows] = await pool.query<RowDataPacket[]>(
        "SELECT COUNT(*) AS cnt FROM adaredi_collections"
      );
      if (Number(rows[0]?.cnt || 0) === 0) {
        const conn = await pool.getConnection();
        try {
          await conn.beginTransaction();
          await writeRelationalStore(conn, createSeedData());
          await conn.commit();
        } catch (err) {
          await conn.rollback();
          throw err;
        } finally {
          conn.release();
        }
      }
    })().catch((err) => {
      globalThis.__adarediMysqlInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__adarediMysqlInitPromise;
}

function getDbFilePath(): string {
  if (process.env.ADAREDI_DB_PATH) {
    return path.resolve(process.env.ADAREDI_DB_PATH);
  }
  return path.join(process.cwd(), "data", "store.json");
}

let writeChain: Promise<unknown> = Promise.resolve();

async function ensureStoreFile(filePath: string): Promise<StoreData> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as StoreData;
    const paymentMethodOrder = normalizePaymentMethodOrder(
      parsed.settings?.paymentMethodOrder
    );
    parsed.settings = {
      paymentMethodOrder,
      enabledPaymentMethods: normalizeEnabledPaymentMethods(
        parsed.settings?.enabledPaymentMethods,
        paymentMethodOrder
      ),
    };
    ensureExtraPillowcaseVariants(parsed.products);
    return parsed;
  } catch {
    const seed = createSeedData();
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(seed, null, 2), "utf8");
    await fs.rename(tmp, filePath);
    return seed;
  }
}

function isTransientDbError(err: unknown): boolean {
  const code = (err as { code?: string })?.code;
  return (
    code === "ECONNRESET" ||
    code === "PROTOCOL_CONNECTION_LOST" ||
    code === "ETIMEDOUT" ||
    code === "EPIPE" ||
    code === "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR"
  );
}

async function resetMysqlPool(): Promise<void> {
  const pool = globalThis.__adarediMysqlPool;
  globalThis.__adarediMysqlPool = undefined;
  globalThis.__adarediMysqlInitPromise = undefined;
  if (pool) {
    await pool.end().catch(() => undefined);
  }
}

export async function readStore(): Promise<StoreData> {
  if (getDatabaseUrl()) {
    try {
      await ensureMysqlSchemaAndSeed();
      return await queryRelationalStore(getMysqlPool());
    } catch (err) {
      if (isTransientDbError(err)) {
        await resetMysqlPool();
        await ensureMysqlSchemaAndSeed();
        return queryRelationalStore(getMysqlPool());
      }
      throw err;
    }
  }

  await writeChain;
  return ensureStoreFile(getDbFilePath());
}

export async function mutateStore<T>(
  updater: (draft: StoreData) => T | Promise<T>
): Promise<T> {
  if (getDatabaseUrl()) {
    await ensureMysqlSchemaAndSeed();
    const op = writeChain.then(async () => {
      const pool = getMysqlPool();
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const data = await queryRelationalStore(conn);
        const result = await updater(data);
        await writeRelationalStore(conn, data);
        await conn.commit();
        return result;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    });
    writeChain = op.catch(() => undefined);
    return op;
  }

  const filePath = getDbFilePath();

  const op = writeChain.then(async () => {
    const data = await ensureStoreFile(filePath);
    const result = await updater(data);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, filePath);
    return result;
  });

  writeChain = op.catch(() => undefined);
  return op;
}
