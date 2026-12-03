import {
  AlertTriangle,
  ArrowLeft,
  Box,
  DollarSign,
  Eye,
  LayoutDashboard,
  LayoutTemplate,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminApi, ordersApi, productsApi } from '../services/api';
import { AdminStats, AdminUserSummary, Order, OrderStatus, Product, UserRole } from '../types';
import { FALLBACK_IMAGE, formatCurrency, formatDate } from '../utils/format';
import { LandingPagesPanel } from './admin/LandingPagesPanel';
import { OrderDetailModal } from './admin/OrderDetailModal';
import { ProductFormModal } from './admin/ProductFormModal';

interface AdminViewProps {
  products: Product[];
  onProductsChanged: () => void;
  onExitAdmin: () => void;
  onOpenAuth: () => void;
  onNotify: (message: string) => void;
  onOpenLandingPage: (slug: string, queryString?: string) => void;
}

type AdminSection = 'overview' | 'products' | 'orders' | 'users' | 'landing';

const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'shipping', label: 'Đang giao hàng' },
  { value: 'delivered', label: 'Đã giao' },
  { value: 'cancelled', label: 'Đã hủy' },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
};

export function AdminView({
  products,
  onProductsChanged,
  onExitAdmin,
  onOpenAuth,
  onNotify,
  onOpenLandingPage,
}: AdminViewProps) {
  const { user, loading: authLoading } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Product filters & modal
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('all');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Order filters & modal
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadStats = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await adminApi.stats();
      setStats(res.stats);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được thống kê.');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify]);

  const loadOrders = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await ordersApi.allOrders();
      setOrders(res.orders);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được đơn hàng.');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify]);

  const loadUsers = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await adminApi.users();
      setUsers(res.users);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được danh sách người dùng.');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    if (section === 'overview') {
      loadStats();
    } else if (section === 'orders') {
      loadOrders();
    } else if (section === 'users') {
      loadUsers();
    }
  }, [user, section, loadStats, loadOrders, loadUsers]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = productCategory === 'all' || p.category === productCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, productSearch, productCategory]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const matchSearch =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.shipping.fullName.toLowerCase().includes(q) ||
        o.shipping.phone.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  async function handleDeleteProduct(product: Product) {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}"?`)) {
      return;
    }
    try {
      await productsApi.remove(product.id);
      onProductsChanged();
      onNotify(`Đã xóa "${product.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa sản phẩm.');
    }
  }

  async function handleUpdateOrderStatus(orderId: string, status: OrderStatus) {
    try {
      const res = await ordersApi.updateStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      setSelectedOrder((prev) => (prev && prev.id === orderId ? res.order : prev));
      if (status === 'cancelled') {
        onProductsChanged();
      }
      if (section === 'overview') {
        loadStats();
      }
      onNotify(`Đã cập nhật trạng thái đơn ${res.order.orderCode}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không cập nhật được trạng thái.');
    }
  }

  async function handleChangeUserRole(targetUser: AdminUserSummary, role: UserRole) {
    try {
      await adminApi.updateUserRole(targetUser.id, role);
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, role } : u)));
      onNotify(`Đã cập nhật quyền cho ${targetUser.name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không đổi được vai trò.');
    }
  }

  if (authLoading) {
    return <div className="page-status">Đang kiểm tra quyền quản trị...</div>;
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="admin-gate">
        <ShieldCheck size={48} className="admin-gate-icon" />
        <h2>Khu vực Quản trị viên</h2>
        <p>
          {user
            ? `Tài khoản "${user.email}" hiện không có quyền quản trị (admin).`
            : 'Vui lòng đăng nhập bằng tài khoản quản trị viên để truy cập bảng điều khiển.'}
        </p>
        <div className="admin-gate-actions">
          <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
            Đăng nhập tài khoản Admin
          </button>
          <button type="button" className="btn btn-secondary" onClick={onExitAdmin}>
            Quay lại cửa hàng
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-portal">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <ShieldCheck size={20} />
          <div>
            <strong>DuaDuaShop Admin</strong>
            <span>{user.name}</span>
          </div>
        </div>

        <nav className="admin-nav">
          <button
            type="button"
            className={section === 'overview' ? 'active' : ''}
            onClick={() => setSection('overview')}
          >
            <LayoutDashboard size={17} />
            <span>Tổng quan</span>
          </button>
          <button
            type="button"
            className={section === 'products' ? 'active' : ''}
            onClick={() => setSection('products')}
          >
            <ShoppingBag size={17} />
            <span>Sản phẩm ({products.length})</span>
          </button>
          <button
            type="button"
            className={section === 'orders' ? 'active' : ''}
            onClick={() => setSection('orders')}
          >
            <PackageCheck size={17} />
            <span>Đơn hàng</span>
          </button>
          <button
            type="button"
            className={section === 'users' ? 'active' : ''}
            onClick={() => setSection('users')}
          >
            <Users size={17} />
            <span>Người dùng</span>
          </button>
          <button
            type="button"
            className={section === 'landing' ? 'active' : ''}
            onClick={() => setSection('landing')}
          >
            <LayoutTemplate size={17} />
            <span>Landing Page</span>
          </button>
        </nav>

        <button type="button" className="btn btn-secondary btn-full" onClick={onExitAdmin}>
          <ArrowLeft size={16} />
          <span>Về trang cửa hàng</span>
        </button>
      </aside>

      <div className="admin-main">
        {section === 'overview' && (
          <div className="admin-section">
            <div className="section-header">
              <div>
                <h2>Tổng quan hệ thống</h2>
                <p className="muted-text">Theo dõi doanh thu, đơn hàng và tình trạng kho</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadStats}>
                Làm mới
              </button>
            </div>

            {loadingData && !stats ? (
              <div className="page-status">Đang tải thống kê...</div>
            ) : (
              stats && (
                <>
                  <div className="kpi-grid">
                    <div className="kpi-card">
                      <div className="kpi-icon kpi-blue">
                        <DollarSign size={20} />
                      </div>
                      <div>
                        <span>Doanh thu (trừ đơn hủy)</span>
                        <strong>{formatCurrency(stats.activeRevenue)}</strong>
                        <small>Đã giao: {formatCurrency(stats.deliveredRevenue)}</small>
                      </div>
                    </div>

                    <div className="kpi-card">
                      <div className="kpi-icon kpi-amber">
                        <PackageCheck size={20} />
                      </div>
                      <div>
                        <span>Tổng đơn hàng</span>
                        <strong>{stats.totalOrders}</strong>
                        <small>{stats.pendingOrders} đơn chờ xác nhận</small>
                      </div>
                    </div>

                    <div className="kpi-card">
                      <div className="kpi-icon kpi-green">
                        <Box size={20} />
                      </div>
                      <div>
                        <span>Sản phẩm trong kho</span>
                        <strong>{stats.totalProducts}</strong>
                        <small>{stats.lowStockProducts.length} sản phẩm sắp hết</small>
                      </div>
                    </div>

                    <div className="kpi-card">
                      <div className="kpi-icon kpi-purple">
                        <Users size={20} />
                      </div>
                      <div>
                        <span>Tài khoản người dùng</span>
                        <strong>{stats.totalUsers}</strong>
                        <small>Khách hàng & Quản trị</small>
                      </div>
                    </div>
                  </div>

                  <div className="status-strip">
                    {ORDER_STATUSES.map((st) => (
                      <div key={st.value} className="status-strip-item">
                        <span className={`status-badge status-${st.value}`}>{st.label}</span>
                        <strong>{stats.ordersByStatus[st.value] || 0}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="overview-panels">
                    <div className="admin-card">
                      <div className="card-header-inline">
                        <h3>Đơn hàng gần đây</h3>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setSection('orders')}
                        >
                          Xem tất cả
                        </button>
                      </div>
                      {stats.recentOrders.length === 0 ? (
                        <p className="muted-text">Chưa có đơn hàng nào.</p>
                      ) : (
                        <div className="table-wrap">
                          <table className="admin-table">
                            <thead>
                              <tr>
                                <th>Mã đơn</th>
                                <th>Khách hàng</th>
                                <th>Tổng tiền</th>
                                <th>Trạng thái</th>
                              </tr>
                            </thead>
                            <tbody>
                              {stats.recentOrders.map((order) => (
                                <tr key={order.id}>
                                  <td>
                                    <strong>{order.orderCode}</strong>
                                  </td>
                                  <td>{order.shipping.fullName}</td>
                                  <td>{formatCurrency(order.total)}</td>
                                  <td>
                                    <span className={`status-badge status-${order.status}`}>
                                      {STATUS_LABELS[order.status]}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="admin-card">
                      <div className="card-header-inline">
                        <h3>
                          <AlertTriangle size={16} style={{ verticalAlign: 'text-bottom' }} /> Cảnh
                          báo sắp hết hàng (≤ 5)
                        </h3>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setSection('products')}
                        >
                          Quản lý kho
                        </button>
                      </div>
                      {stats.lowStockProducts.length === 0 ? (
                        <p className="muted-text">Tất cả sản phẩm đều còn đủ hàng.</p>
                      ) : (
                        <ul className="low-stock-list">
                          {stats.lowStockProducts.map((item) => (
                            <li key={item.id}>
                              <span>{item.name}</span>
                              <span
                                className={`stock-pill ${item.stock > 0 ? 'in-stock' : 'out-stock'}`}
                              >
                                Còn {item.stock}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </>
              )
            )}
          </div>
        )}

        {section === 'products' && (
          <div className="admin-section">
            <div className="section-header">
              <div>
                <h2>Quản lý sản phẩm</h2>
                <p className="muted-text">Thêm mới, chỉnh sửa giá, tồn kho và xóa sản phẩm</p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
              >
                <Plus size={16} />
                <span>Thêm sản phẩm</span>
              </button>
            </div>

            <div className="admin-card">
              <div className="admin-filter-bar">
                <div className="search-box">
                  <Search size={16} className="search-icon" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Tìm tên sản phẩm..."
                  />
                </div>
                <select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                >
                  <option value="all">Tất cả danh mục</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>Danh mục</th>
                      <th>Giá bán</th>
                      <th>Tồn kho</th>
                      <th>Nổi bật</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="table-product-cell">
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_IMAGE;
                              }}
                            />
                            <div>
                              <strong>{p.name}</strong>
                              <small>{p.slug}</small>
                            </div>
                          </div>
                        </td>
                        <td>{p.category}</td>
                        <td>
                          <div>{formatCurrency(p.price)}</div>
                          {p.originalPrice && (
                            <small className="price-original">
                              {formatCurrency(p.originalPrice)}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className={`stock-pill ${p.stock > 5 ? 'in-stock' : 'out-stock'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td>{p.featured ? 'Có' : '—'}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              title="Chỉnh sửa"
                              onClick={() => {
                                setEditingProduct(p);
                                setProductModalOpen(true);
                              }}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Xóa"
                              onClick={() => handleDeleteProduct(p)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {section === 'orders' && (
          <div className="admin-section">
            <div className="section-header">
              <div>
                <h2>Quản lý đơn hàng</h2>
                <p className="muted-text">Xem chi tiết, lọc và cập nhật trạng thái giao hàng</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadOrders}>
                Làm mới
              </button>
            </div>

            <div className="admin-card">
              <div className="admin-filter-bar">
                <div className="search-box">
                  <Search size={16} className="search-icon" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Tìm mã đơn, tên, SĐT, email..."
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as OrderStatus | 'all')}
                >
                  <option value="all">Tất cả trạng thái</option>
                  {ORDER_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              {loadingData ? (
                <p className="page-status">Đang tải đơn hàng...</p>
              ) : filteredOrders.length === 0 ? (
                <p className="page-status">Không có đơn hàng phù hợp.</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Mã đơn</th>
                        <th>Khách hàng</th>
                        <th>Ngày đặt</th>
                        <th>Tổng tiền</th>
                        <th>Trạng thái</th>
                        <th>Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.orderCode}</strong>
                          </td>
                          <td>
                            <div>{order.shipping.fullName}</div>
                            <small>{order.shipping.phone}</small>
                          </td>
                          <td>{formatDate(order.createdAt)}</td>
                          <td>{formatCurrency(order.total)}</td>
                          <td>
                            <select
                              value={order.status}
                              disabled={order.status === 'cancelled'}
                              onChange={(e) =>
                                handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st.value} value={st.value}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Xem chi tiết"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Eye size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'users' && (
          <div className="admin-section">
            <div className="section-header">
              <div>
                <h2>Quản lý người dùng</h2>
                <p className="muted-text">Danh sách tài khoản đã đăng ký và phân quyền quản trị</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadUsers}>
                Làm mới
              </button>
            </div>

            <div className="admin-card">
              {loadingData ? (
                <p className="page-status">Đang tải danh sách người dùng...</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Họ tên</th>
                        <th>Email</th>
                        <th>Ngày tạo</th>
                        <th>Số đơn</th>
                        <th>Đã chi tiêu</th>
                        <th>Vai trò</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <strong>{u.name}</strong>
                          </td>
                          <td>{u.email}</td>
                          <td>{formatDate(u.createdAt)}</td>
                          <td>{u.orderCount}</td>
                          <td>{formatCurrency(u.totalSpent)}</td>
                          <td>
                            <select
                              value={u.role}
                              disabled={u.id === user.id}
                              onChange={(e) =>
                                handleChangeUserRole(u, e.target.value as UserRole)
                              }
                            >
                              <option value="customer">Khách hàng</option>
                              <option value="admin">Quản trị viên</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'landing' && (
          <LandingPagesPanel onNotify={onNotify} onOpenLandingPage={onOpenLandingPage} />
        )}
      </div>

      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onSaved={(msg) => {
          onProductsChanged();
          onNotify(msg);
        }}
      />

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleUpdateOrderStatus}
      />
    </div>
  );
}
