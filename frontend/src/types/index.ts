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

export interface Order {
  id: string;
  orderCode: string;
  userId?: string;
  customerEmail: string;
  shipping: ShippingInfo;
  paymentMethod: 'cod' | 'bank_transfer';
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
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
