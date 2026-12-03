import {
  AdminStats,
  AdminUserSummary,
  Coupon,
  LandingPage,
  Order,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductReview,
  RenderedLandingPageResponse,
  ShippingInfo,
  User,
  UserRole,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'duaduashop_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as { message?: string } & T;
  if (!response.ok) {
    throw new Error(data.message || 'Đã có lỗi xảy ra khi kết nối máy chủ.');
  }
  return data;
}

export const authApi = {
  login(email: string, password: string) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  register(name: string, email: string, password: string) {
    return request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },
  me() {
    return request<{ user: User }>('/auth/me');
  },
};

export interface ProductQuery {
  search?: string;
  category?: string;
  sort?: string;
}

export interface CreateProductPayload {
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  categoryId?: string;
  category?: string;
  imageUrl: string;
  stock: number;
  featured?: boolean;
}

export const productsApi = {
  list(query: ProductQuery = {}) {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.category && query.category !== 'all') params.set('category', query.category);
    if (query.sort) params.set('sort', query.sort);
    const qs = params.toString();
    return request<{ products: Product[]; total: number }>(`/products${qs ? `?${qs}` : ''}`);
  },
  categories() {
    return request<{ categories: string[] }>('/products/categories');
  },
  create(payload: CreateProductPayload) {
    return request<{ product: Product }>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<Omit<CreateProductPayload, 'originalPrice'> & { originalPrice?: number | null }>) {
    return request<{ product: Product }>(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<{ message: string }>(`/products/${id}`, {
      method: 'DELETE',
    });
  },
};

export interface CreateOrderPayload {
  customerEmail: string;
  shipping: ShippingInfo;
  channel?: OrderChannel;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  items: { productId: string; quantity: number }[];
}

export const ordersApi = {
  create(payload: CreateOrderPayload) {
    return request<{ order: Order }>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  createPos(
    payload: CreateOrderPayload & {
      paymentStatus: 'paid' | 'unpaid';
      markDelivered: boolean;
    }
  ) {
    return request<{ order: Order }>('/orders/pos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  myOrders() {
    return request<{ orders: Order[] }>('/orders/my');
  },
  cancelMyOrder(id: string) {
    return request<{ order: Order }>(`/orders/${id}/cancel`, {
      method: 'POST',
    });
  },
  allOrders() {
    return request<{ orders: Order[] }>('/orders');
  },
  updateStatus(id: string, status: OrderStatus) {
    return request<{ order: Order }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  updatePayment(id: string, paymentStatus: PaymentStatus) {
    return request<{ order: Order }>(`/orders/${id}/payment`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus }),
    });
  },
};

export const couponsApi = {
  validate(code: string, subtotal: number) {
    return request<{ valid: boolean; coupon: Coupon; discountAmount: number }>(
      '/coupons/validate',
      {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      }
    );
  },
  list() {
    return request<{ coupons: Coupon[] }>('/coupons');
  },
  create(payload: {
    code: string;
    description: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    minOrderValue: number;
    maxDiscount?: number;
    usageLimit?: number;
    active: boolean;
    expiresAt?: string;
  }) {
    return request<{ coupon: Coupon }>('/coupons', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<{ active: boolean }>) {
    return request<{ coupon: Coupon }>(`/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<{ message: string }>(`/coupons/${id}`, {
      method: 'DELETE',
    });
  },
};

export const reviewsApi = {
  listByProduct(productId: string) {
    return request<{ reviews: ProductReview[] }>(`/reviews/product/${productId}`);
  },
  create(productId: string, payload: { rating: number; comment: string }) {
    return request<{ review: ProductReview }>(`/reviews/product/${productId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<{ message: string }>(`/reviews/${id}`, {
      method: 'DELETE',
    });
  },
};

export const adminApi = {
  stats() {
    return request<{ stats: AdminStats }>('/admin/stats');
  },
  users() {
    return request<{ users: AdminUserSummary[] }>('/admin/users');
  },
  updateUserRole(id: string, role: UserRole) {
    return request<{ user: User }>(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },
};

export interface LandingPagePayload {
  title: string;
  slug: string;
  htmlTemplate: string;
  defaultVariables: Record<string, string>;
  published: boolean;
}

export const landingPagesApi = {
  list() {
    return request<{ landingPages: LandingPage[] }>('/landing-pages');
  },
  create(payload: LandingPagePayload) {
    return request<{ landingPage: LandingPage }>('/landing-pages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<LandingPagePayload>) {
    return request<{ landingPage: LandingPage }>(`/landing-pages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<{ message: string }>(`/landing-pages/${id}`, {
      method: 'DELETE',
    });
  },
  getPublic(slug: string, queryString: string) {
    const qs = queryString ? (queryString.startsWith('?') ? queryString : `?${queryString}`) : '';
    return request<RenderedLandingPageResponse>(
      `/landing-pages/public/${encodeURIComponent(slug)}${qs}`
    );
  },
};
