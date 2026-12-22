import fs from "node:fs/promises";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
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
  var __adarediPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __adarediPgInitPromise: Promise<void> | undefined;
}

function getDatabaseUrl(): string | null {
  // Allow isolated file-based E2E tests via ADAREDI_DB_PATH
  if (process.env.ADAREDI_DB_PATH) {
    return null;
  }
  const url = (process.env.DATABASE_URL || "").trim();
  return url.length > 0 ? url : null;
}

export function getDatabaseMode(): "supabase-postgres" | "local-json" {
  return getDatabaseUrl() ? "supabase-postgres" : "local-json";
}

function getPgPool(): Pool {
  if (!globalThis.__adarediPgPool) {
    const connectionString = getDatabaseUrl();
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }
    const isLocalHost =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");

    globalThis.__adarediPgPool = new Pool({
      connectionString,
      ssl: isLocalHost ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalThis.__adarediPgPool;
}

async function queryRelationalStore(db: Pool | PoolClient): Promise<StoreData> {
  const [
    colRes,
    prodRes,
    varRes,
    userRes,
    promoRes,
    orderRes,
    orderItemRes,
    revRes,
    inqRes,
    subRes,
  ] = await Promise.all([
    db.query("SELECT * FROM public.collections ORDER BY sort_order ASC, id ASC"),
    db.query("SELECT * FROM public.products ORDER BY sort_order ASC, created_at DESC"),
    db.query("SELECT * FROM public.product_variants ORDER BY product_id ASC, sort_order ASC, id ASC"),
    db.query("SELECT * FROM public.users ORDER BY created_at ASC"),
    db.query("SELECT * FROM public.promo_codes ORDER BY code ASC"),
    db.query("SELECT * FROM public.orders ORDER BY created_at DESC"),
    db.query("SELECT * FROM public.order_items ORDER BY id ASC"),
    db.query("SELECT * FROM public.reviews ORDER BY created_at DESC"),
    db.query("SELECT * FROM public.contact_inquiries ORDER BY created_at DESC"),
    db.query("SELECT * FROM public.newsletter_subscribers ORDER BY subscribed_at DESC"),
  ]);

  const variantsByProduct = new Map<string, ProductVariant[]>();
  for (const row of varRes.rows) {
    const list = variantsByProduct.get(row.product_id) ?? [];
    list.push({
      id: row.id,
      size: row.size as BedSize,
      sheetStyle: row.sheet_style as SheetStyle,
      ...(row.bed_size ? { bedSize: row.bed_size } : {}),
      ...(row.sheet_size ? { sheetSize: row.sheet_size } : {}),
      sku: row.sku,
      dimensions: row.dimensions,
      price: Number(row.price),
      ...(row.compare_at_price !== null && row.compare_at_price !== undefined
        ? { compareAtPrice: Number(row.compare_at_price) }
        : {}),
      stock: Number(row.stock),
    });
    variantsByProduct.set(row.product_id, list);
  }

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of orderItemRes.rows) {
    const list = itemsByOrder.get(row.order_id) ?? [];
    list.push({
      productId: row.product_id,
      productSlug: row.product_slug,
      productName: row.product_name,
      image: row.image,
      variantId: row.variant_id,
      size: row.size as BedSize,
      ...(row.sheet_style ? { sheetStyle: row.sheet_style as SheetStyle } : {}),
      sku: row.sku,
      unitPrice: Number(row.unit_price),
      quantity: Number(row.quantity),
      lineTotal: Number(row.line_total),
    });
    itemsByOrder.set(row.order_id, list);
  }

  const collections: Collection[] = colRes.rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    subtitle: r.subtitle,
    description: r.description,
    image: r.image,
    accentColor: r.accent_color,
  }));

  const products: Product[] = prodRes.rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    subtitle: r.subtitle,
    description: r.description,
    collectionSlug: r.collection_slug,
    fabricTier: r.fabric_tier as FabricTier,
    ...(r.is_accessory ? { isAccessory: true } : {}),
    fabric: r.fabric,
    threadCount: Number(r.thread_count),
    weave: r.weave,
    colorName: r.color_name,
    colorHex: r.color_hex,
    images: r.images ?? [],
    variants: variantsByProduct.get(r.id) ?? [],
    whatsIncluded: r.whats_included ?? [],
    careInstructions: r.care_instructions ?? [],
    badges: r.badges ?? [],
    featured: Boolean(r.featured),
    bestseller: Boolean(r.bestseller),
    rating: Number(r.rating),
    reviewCount: Number(r.review_count),
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const users: User[] = userRes.rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    ...(r.phone ? { phone: r.phone } : {}),
    role: r.role as UserRole,
    passwordHash: r.password_hash,
    passwordSalt: r.password_salt,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const promoCodes: PromoCode[] = promoRes.rows.map((r) => ({
    code: r.code,
    description: r.description,
    discountType: r.discount_type as PromoCode["discountType"],
    value: Number(r.value),
    minSubtotal: Number(r.min_subtotal),
    active: Boolean(r.active),
  }));

  const orders: Order[] = orderRes.rows.map((r) => ({
    id: r.id,
    orderNumber: r.order_number,
    ...(r.user_id ? { userId: r.user_id } : {}),
    items: itemsByOrder.get(r.id) ?? [],
    shippingAddress: {
      fullName: r.customer_name,
      email: r.customer_email,
      phone: r.customer_phone,
      addressLine1: r.address_line1,
      ...(r.address_line2 ? { addressLine2: r.address_line2 } : {}),
      city: r.city,
      district: r.district,
      ...(r.postal_code ? { postalCode: r.postal_code } : {}),
      ...(r.notes ? { notes: r.notes } : {}),
    },
    paymentMethod: r.payment_method as PaymentMethod,
    ...(r.payment_reference ? { paymentReference: r.payment_reference } : {}),
    ...(r.promo_code ? { promoCode: r.promo_code } : {}),
    subtotal: Number(r.subtotal),
    discountAmount: Number(r.discount_amount),
    shippingFee: Number(r.shipping_fee),
    total: Number(r.total),
    status: r.status as OrderStatus,
    ...(r.tracking_note ? { trackingNote: r.tracking_note } : {}),
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  }));

  const reviews: Review[] = revRes.rows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    productSlug: r.product_slug,
    authorName: r.author_name,
    location: r.location,
    rating: Number(r.rating),
    title: r.title,
    comment: r.comment,
    verifiedPurchase: Boolean(r.verified_purchase),
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const inquiries: ContactInquiry[] = inqRes.rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    subject: r.subject,
    message: r.message,
    status: r.status as "new" | "read",
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const subscribers: NewsletterSubscriber[] = subRes.rows.map((r) => ({
    email: r.email,
    subscribedAt: new Date(r.subscribed_at).toISOString(),
  }));

  return {
    collections,
    products,
    reviews,
    promoCodes,
    users,
    orders,
    inquiries,
    subscribers,
  };
}

async function writeRelationalStore(client: PoolClient, data: StoreData): Promise<void> {
  // Collections (upsert + prune removed)
  for (let i = 0; i < data.collections.length; i++) {
    const c = data.collections[i];
    await client.query(
      `INSERT INTO public.collections (id, slug, name, subtitle, description, image, accent_color, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO UPDATE SET
         slug=EXCLUDED.slug, name=EXCLUDED.name, subtitle=EXCLUDED.subtitle,
         description=EXCLUDED.description, image=EXCLUDED.image,
         accent_color=EXCLUDED.accent_color, sort_order=EXCLUDED.sort_order`,
      [c.id, c.slug, c.name, c.subtitle, c.description, c.image, c.accentColor, i]
    );
  }

  // Products & variants (upsert + prune deleted)
  const productIds = data.products.map((p) => p.id);
  for (let i = 0; i < data.products.length; i++) {
    const p = data.products[i];
    await client.query(
      `INSERT INTO public.products (
         id, slug, name, subtitle, description, collection_slug, fabric_tier, is_accessory,
         fabric, thread_count, weave, color_name, color_hex, images, whats_included,
         care_instructions, badges, featured, bestseller, rating, review_count, sort_order, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
       ON CONFLICT (id) DO UPDATE SET
         slug=EXCLUDED.slug, name=EXCLUDED.name, subtitle=EXCLUDED.subtitle,
         description=EXCLUDED.description, collection_slug=EXCLUDED.collection_slug,
         fabric_tier=EXCLUDED.fabric_tier, is_accessory=EXCLUDED.is_accessory,
         fabric=EXCLUDED.fabric, thread_count=EXCLUDED.thread_count, weave=EXCLUDED.weave,
         color_name=EXCLUDED.color_name, color_hex=EXCLUDED.color_hex, images=EXCLUDED.images,
         whats_included=EXCLUDED.whats_included, care_instructions=EXCLUDED.care_instructions,
         badges=EXCLUDED.badges, featured=EXCLUDED.featured, bestseller=EXCLUDED.bestseller,
         rating=EXCLUDED.rating, review_count=EXCLUDED.review_count, sort_order=EXCLUDED.sort_order`,
      [
        p.id,
        p.slug,
        p.name,
        p.subtitle,
        p.description,
        p.collectionSlug,
        p.fabricTier,
        Boolean(p.isAccessory),
        p.fabric,
        p.threadCount,
        p.weave,
        p.colorName,
        p.colorHex,
        p.images,
        p.whatsIncluded,
        p.careInstructions,
        p.badges,
        p.featured,
        p.bestseller,
        p.rating,
        p.reviewCount,
        i,
        p.createdAt,
      ]
    );

    const variantIds = p.variants.map((v) => v.id);
    for (let j = 0; j < p.variants.length; j++) {
      const v = p.variants[j];
      await client.query(
        `INSERT INTO public.product_variants (
           id, product_id, size, sheet_style, bed_size, sheet_size, sku, dimensions,
           price, compare_at_price, stock, sort_order
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (id) DO UPDATE SET
           size=EXCLUDED.size, sheet_style=EXCLUDED.sheet_style, bed_size=EXCLUDED.bed_size,
           sheet_size=EXCLUDED.sheet_size, sku=EXCLUDED.sku, dimensions=EXCLUDED.dimensions,
           price=EXCLUDED.price, compare_at_price=EXCLUDED.compare_at_price,
           stock=EXCLUDED.stock, sort_order=EXCLUDED.sort_order`,
        [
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
          j,
        ]
      );
    }

    if (variantIds.length > 0) {
      await client.query(
        "DELETE FROM public.product_variants WHERE product_id = $1 AND NOT (id = ANY($2::text[]))",
        [p.id, variantIds]
      );
    } else {
      await client.query("DELETE FROM public.product_variants WHERE product_id = $1", [p.id]);
    }
  }

  if (productIds.length > 0) {
    await client.query("DELETE FROM public.products WHERE NOT (id = ANY($1::text[]))", [productIds]);
  }

  // Users (upsert)
  for (const u of data.users) {
    await client.query(
      `INSERT INTO public.users (id, name, email, phone, role, password_hash, password_salt, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO UPDATE SET
         name=EXCLUDED.name, email=EXCLUDED.email, phone=EXCLUDED.phone,
         role=EXCLUDED.role, password_hash=EXCLUDED.password_hash,
         password_salt=EXCLUDED.password_salt`,
      [u.id, u.name, u.email, u.phone ?? null, u.role, u.passwordHash, u.passwordSalt, u.createdAt]
    );
  }

  // Promo codes
  const promoCodes = data.promoCodes.map((pr) => pr.code);
  for (const pr of data.promoCodes) {
    await client.query(
      `INSERT INTO public.promo_codes (code, description, discount_type, value, min_subtotal, active)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (code) DO UPDATE SET
         description=EXCLUDED.description, discount_type=EXCLUDED.discount_type,
         value=EXCLUDED.value, min_subtotal=EXCLUDED.min_subtotal, active=EXCLUDED.active`,
      [pr.code, pr.description, pr.discountType, pr.value, pr.minSubtotal, pr.active]
    );
  }
  if (promoCodes.length > 0) {
    await client.query("DELETE FROM public.promo_codes WHERE NOT (code = ANY($1::text[]))", [promoCodes]);
  } else {
    await client.query("DELETE FROM public.promo_codes");
  }

  // Orders & order items
  for (const o of data.orders) {
    const a = o.shippingAddress;
    await client.query(
      `INSERT INTO public.orders (
         id, order_number, user_id, customer_name, customer_email, customer_phone,
         address_line1, address_line2, city, district, postal_code, notes,
         payment_method, payment_reference, promo_code, subtotal, discount_amount,
         shipping_fee, total, status, tracking_note, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
       ON CONFLICT (id) DO UPDATE SET
         user_id=EXCLUDED.user_id, customer_name=EXCLUDED.customer_name,
         customer_email=EXCLUDED.customer_email, customer_phone=EXCLUDED.customer_phone,
         address_line1=EXCLUDED.address_line1, address_line2=EXCLUDED.address_line2,
         city=EXCLUDED.city, district=EXCLUDED.district, postal_code=EXCLUDED.postal_code,
         notes=EXCLUDED.notes, payment_method=EXCLUDED.payment_method,
         payment_reference=EXCLUDED.payment_reference, promo_code=EXCLUDED.promo_code,
         subtotal=EXCLUDED.subtotal, discount_amount=EXCLUDED.discount_amount,
         shipping_fee=EXCLUDED.shipping_fee, total=EXCLUDED.total,
         status=EXCLUDED.status, tracking_note=EXCLUDED.tracking_note,
         updated_at=EXCLUDED.updated_at`,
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
        o.createdAt,
        o.updatedAt,
      ]
    );

    await client.query("DELETE FROM public.order_items WHERE order_id = $1", [o.id]);
    for (const item of o.items) {
      await client.query(
        `INSERT INTO public.order_items (
           order_id, product_id, product_slug, product_name, image, variant_id,
           size, sheet_style, sku, unit_price, quantity, line_total
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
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

  // Reviews
  for (const r of data.reviews) {
    await client.query(
      `INSERT INTO public.reviews (
         id, product_id, product_slug, author_name, location, rating, title,
         comment, verified_purchase, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (id) DO UPDATE SET
         rating=EXCLUDED.rating, title=EXCLUDED.title, comment=EXCLUDED.comment,
         verified_purchase=EXCLUDED.verified_purchase`,
      [
        r.id,
        r.productId,
        r.productSlug,
        r.authorName,
        r.location,
        r.rating,
        r.title,
        r.comment,
        r.verifiedPurchase,
        r.createdAt,
      ]
    );
  }

  // Contact inquiries
  for (const inq of data.inquiries) {
    await client.query(
      `INSERT INTO public.contact_inquiries (id, name, email, phone, subject, message, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO UPDATE SET status=EXCLUDED.status`,
      [inq.id, inq.name, inq.email, inq.phone, inq.subject, inq.message, inq.status, inq.createdAt]
    );
  }

  // Newsletter subscribers
  for (const s of data.subscribers) {
    await client.query(
      `INSERT INTO public.newsletter_subscribers (email, subscribed_at)
       VALUES ($1,$2)
       ON CONFLICT (email) DO NOTHING`,
      [s.email, s.subscribedAt]
    );
  }

  // Prune collections only after dependent products are updated/pruned
  const collectionIds = data.collections.map((c) => c.id);
  if (collectionIds.length > 0) {
    await client.query(
      "DELETE FROM public.collections WHERE NOT (id = ANY($1::text[]))",
      [collectionIds]
    );
  }
}

async function ensurePostgresSeeded(): Promise<void> {
  if (!globalThis.__adarediPgInitPromise) {
    globalThis.__adarediPgInitPromise = (async () => {
      const pool = getPgPool();
      const countRes = await pool.query<{ count: string }>(
        "SELECT count(*)::text AS count FROM public.collections"
      );
      if (Number(countRes.rows[0]?.count || 0) === 0) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          await writeRelationalStore(client, createSeedData());
          await client.query("COMMIT");
        } catch (err) {
          await client.query("ROLLBACK");
          throw err;
        } finally {
          client.release();
        }
      }
    })().catch((err) => {
      globalThis.__adarediPgInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__adarediPgInitPromise;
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
    return JSON.parse(raw) as StoreData;
  } catch {
    const seed = createSeedData();
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(seed, null, 2), "utf8");
    await fs.rename(tmp, filePath);
    return seed;
  }
}

export async function readStore(): Promise<StoreData> {
  if (getDatabaseUrl()) {
    await ensurePostgresSeeded();
    return queryRelationalStore(getPgPool());
  }

  await writeChain;
  return ensureStoreFile(getDbFilePath());
}

export async function mutateStore<T>(
  updater: (draft: StoreData) => T | Promise<T>
): Promise<T> {
  if (getDatabaseUrl()) {
    await ensurePostgresSeeded();
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(749201)");
      const data = await queryRelationalStore(client);
      const result = await updater(data);
      await writeRelationalStore(client, data);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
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
