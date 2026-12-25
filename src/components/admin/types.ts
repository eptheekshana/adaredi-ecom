import type {
  BedSize,
  Collection,
  ContactInquiry,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  PromoCode,
  Review,
  SheetStyle,
  StoreSettings,
  UserRole,
} from "@/server/types";

export interface LowStockVariant {
  productId: string;
  productName: string;
  slug: string;
  variantId: string;
  size: BedSize;
  sheetStyle: SheetStyle;
  sku: string;
  stock: number;
  price: number;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export interface DashboardPayload {
  metrics: {
    totalRevenue: number;
    averageOrderValue: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    failedOrders: number;
    cancelledOrders: number;
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalInquiries: number;
    unreadInquiries: number;
    subscribersCount: number;
    totalCustomers: number;
    activePromosCount: number;
    totalReviews: number;
  };
  analytics: {
    ordersByStatus: Record<OrderStatus, number>;
    revenueByPaymentMethod: Array<{
      method: PaymentMethod;
      orders: number;
      revenue: number;
    }>;
    topProducts: Array<{
      productId: string;
      productSlug: string;
      productName: string;
      unitsSold: number;
      revenue: number;
    }>;
  };
  lowStockVariants: LowStockVariant[];
  orders: Order[];
  products: Product[];
  collections: Collection[];
  inquiries: ContactInquiry[];
  promoCodes: PromoCode[];
  subscribers: NewsletterSubscriber[];
  customers: AdminCustomer[];
  reviews: Review[];
  settings: StoreSettings;
}

export type AdminTabId =
  | "overview"
  | "orders"
  | "products"
  | "payments"
  | "inquiries"
  | "marketing";

export function csvEscape(value: string | number | undefined | null): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | undefined | null>>) {
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) => row.map(csvEscape).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
