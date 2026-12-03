export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  categoryId?: string;
  category: string;
  imageUrl: string;
  stock: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
}

export interface ShippingInfo {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  note?: string;
}

export type OrderChannel = 'web' | 'pos' | 'social' | 'landing_page';
export type PaymentMethod = 'cod' | 'bank_transfer' | 'cash';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export interface Order {
  id: string;
  orderCode: string;
  userId?: string;
  customerEmail: string;
  shipping: ShippingInfo;
  channel?: OrderChannel;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  couponCode?: string;
  discountAmount?: number;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  shipment?: {
    trackingCode: string;
    carrier: string;
    status: string;
    updatedAt: string;
  };
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId?: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AdminUserSummary extends User {
  orderCount: number;
  totalSpent: number;
}

export interface AdminStats {
  totalProducts: number;
  totalUsers: number;
  totalOrders: number;
  pendingOrders: number;
  activeRevenue: number;
  deliveredRevenue: number;
  ordersByStatus: Record<OrderStatus, number>;
  lowStockProducts: Product[];
  recentOrders: Order[];
  revenueByChannel?: { channel: string; count: number; revenue: number }[];
  topProducts?: { productId: string; productName: string; unitsSold: number; revenue: number }[];
  financeSummary?: { totalIncome: number; totalExpense: number; netProfit: number };
}

export interface LandingPage {
  id: string;
  title: string;
  slug: string;
  htmlTemplate: string;
  defaultVariables: Record<string, string>;
  published: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface RenderedLandingPageResponse {
  landingPage: {
    id: string;
    title: string;
    slug: string;
    published: boolean;
    views: number;
    updatedAt: string;
  };
  variables: Record<string, string>;
  renderedHtml: string;
}
