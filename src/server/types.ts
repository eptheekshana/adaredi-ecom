export type BedSize =
  | "Single"
  | "Double"
  | "Queen"
  | "King"
  | "Super King"
  | "Standard";

export type SheetStyle = "Flat Set" | "Fitted Set" | "Each";

export type FabricTier = "fully-cotton" | "twill-cotton";

export interface ProductVariant {
  id: string;
  size: BedSize;
  sheetStyle: SheetStyle;
  bedSize?: string;
  sheetSize?: string;
  sku: string;
  dimensions: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  collectionSlug: string;
  fabricTier: FabricTier;
  isAccessory?: boolean;
  fabric: string;
  threadCount: number;
  weave: string;
  colorName: string;
  colorHex: string;
  images: string[];
  variants: ProductVariant[];
  whatsIncluded: string[];
  careInstructions: string[];
  badges: string[];
  featured: boolean;
  bestseller: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
  accentColor: string;
}

export interface Review {
  id: string;
  productId: string;
  productSlug: string;
  authorName: string;
  location: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface PromoCode {
  code: string;
  description: string;
  discountType: "percentage" | "fixed" | "freeship";
  value: number;
  minSubtotal: number;
  active: boolean;
}

export type UserRole = "customer" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash" | "passwordSalt">;

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "failed"
  | "cancelled";

export type PaymentMethod =
  | "cod"
  | "payhere"
  | "payments_lk"
  | "mintpay"
  | "koko"
  | "bank_transfer"
  | "card";

export type CheckoutPaymentMethod = Exclude<PaymentMethod, "card">;

export interface StoreSettings {
  enabledPaymentMethods: CheckoutPaymentMethod[];
  paymentMethodOrder: CheckoutPaymentMethod[];
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  image: string;
  variantId: string;
  size: BedSize;
  sheetStyle?: SheetStyle;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  district: string;
  postalCode?: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  promoCode?: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  trackingNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: "new" | "read";
  createdAt: string;
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

export interface StoreData {
  collections: Collection[];
  products: Product[];
  reviews: Review[];
  promoCodes: PromoCode[];
  users: User[];
  orders: Order[];
  inquiries: ContactInquiry[];
  subscribers: NewsletterSubscriber[];
  settings: StoreSettings;
}
