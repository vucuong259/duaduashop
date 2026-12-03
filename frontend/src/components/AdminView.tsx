import {
  AlertTriangle,
  ArrowLeft,
  Box,
  Briefcase,
  Boxes,
  DollarSign,
  FolderTree,
  HeartHandshake,
  LayoutDashboard,
  LayoutTemplate,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Tag,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../services/api';
import { AdminStats, AdminUserSummary, OrderStatus, Product, UserRole } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import { LandingPagesPanel } from './admin/LandingPagesPanel';
import { CouponsModule } from './admin/modules/CouponsModule';
import { CrmModule } from './admin/modules/CrmModule';
import { FinanceModule } from './admin/modules/FinanceModule';
import { HrModule } from './admin/modules/HrModule';
import { InventoryModule } from './admin/modules/InventoryModule';
import { MasterDataModule } from './admin/modules/MasterDataModule';
import { PurchasingModule } from './admin/modules/PurchasingModule';
import { SalesModule } from './admin/modules/SalesModule';
import { ShippingModule } from './admin/modules/ShippingModule';

interface AdminViewProps {
  products: Product[];
  onProductsChanged: () => void;
  onExitAdmin: () => void;
  onOpenAuth: () => void;
  onNotify: (message: string) => void;
  onOpenLandingPage: (slug: string, queryString?: string) => void;
}

type AdminSection =
  | 'overview'
  | 'sales'
  | 'inventory'
  | 'purchasing'
  | 'shipping'
  | 'finance'
  | 'crm'
  | 'hr'
  | 'coupons'
  | 'landing'
  | 'masterData'
  | 'accounts';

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
  const [accounts, setAccounts] = useState<AdminUserSummary[]>([]);
  const [loadingData, setLoadingData] = useState(false);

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

  const loadAccounts = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await adminApi.users();
      setAccounts(res.users);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được danh sách tài khoản.');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    if (section === 'overview') {
      loadStats();
    } else if (section === 'accounts') {
      loadAccounts();
    }
  }, [user, section, loadStats, loadAccounts]);

  async function handleChangeUserRole(targetUser: AdminUserSummary, role: UserRole) {
    try {
      await adminApi.updateUserRole(targetUser.id, role);
      setAccounts((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, role } : u)));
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
            <strong>DuaDuaShop ERP</strong>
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

          <div className="admin-nav-group">Bán hàng &amp; Chuỗi cung ứng</div>
          <button
            type="button"
            className={section === 'sales' ? 'active' : ''}
            onClick={() => setSection('sales')}
          >
            <ShoppingBag size={17} />
            <span>Quản lý bán hàng</span>
          </button>
          <button
            type="button"
            className={section === 'inventory' ? 'active' : ''}
            onClick={() => setSection('inventory')}
          >
            <Boxes size={17} />
            <span>Quản lý kho</span>
          </button>
          <button
            type="button"
            className={section === 'purchasing' ? 'active' : ''}
            onClick={() => setSection('purchasing')}
          >
            <ShoppingCart size={17} />
            <span>Quản lý mua hàng</span>
          </button>
          <button
            type="button"
            className={section === 'shipping' ? 'active' : ''}
            onClick={() => setSection('shipping')}
          >
            <Truck size={17} />
            <span>Quản lý vận chuyển</span>
          </button>

          <div className="admin-nav-group">Tài chính &amp; Con người</div>
          <button
            type="button"
            className={section === 'finance' ? 'active' : ''}
            onClick={() => setSection('finance')}
          >
            <Wallet size={17} />
            <span>Kế toán tài chính</span>
          </button>
          <button
            type="button"
            className={section === 'crm' ? 'active' : ''}
            onClick={() => setSection('crm')}
          >
            <HeartHandshake size={17} />
            <span>Quản trị CRM</span>
          </button>
          <button
            type="button"
            className={section === 'hr' ? 'active' : ''}
            onClick={() => setSection('hr')}
          >
            <Briefcase size={17} />
            <span>Quản lý nhân sự</span>
          </button>

          <div className="admin-nav-group">Marketing &amp; Hệ thống</div>
          <button
            type="button"
            className={section === 'coupons' ? 'active' : ''}
            onClick={() => setSection('coupons')}
          >
            <Tag size={17} />
            <span>Mã giảm giá</span>
          </button>
          <button
            type="button"
            className={section === 'landing' ? 'active' : ''}
            onClick={() => setSection('landing')}
          >
            <LayoutTemplate size={17} />
            <span>Landing Page</span>
          </button>
          <button
            type="button"
            className={section === 'masterData' ? 'active' : ''}
            onClick={() => setSection('masterData')}
          >
            <FolderTree size={17} />
            <span>Danh mục chuẩn</span>
          </button>
          <button
            type="button"
            className={section === 'accounts' ? 'active' : ''}
            onClick={() => setSection('accounts')}
          >
            <Users size={17} />
            <span>Tài khoản hệ thống</span>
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
                <h2>Tổng quan doanh nghiệp</h2>
                <p className="muted-text">
                  Điều phối toàn bộ Bán hàng, Kho, Mua hàng, Vận chuyển, Tài chính, CRM và Nhân sự
                </p>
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
                        <span>Doanh thu đơn hàng</span>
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
                        <TrendingUp size={20} />
                      </div>
                      <div>
                        <span>Lợi nhuận tài chính</span>
                        <strong>
                          {formatCurrency(stats.financeSummary?.netProfit ?? 0)}
                        </strong>
                        <small>
                          Thu {formatCurrency(stats.financeSummary?.totalIncome ?? 0)} • Chi{' '}
                          {formatCurrency(stats.financeSummary?.totalExpense ?? 0)}
                        </small>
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
                          onClick={() => setSection('sales')}
                        >
                          Mở Quản lý bán hàng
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
                          onClick={() => setSection('inventory')}
                        >
                          Mở Quản lý kho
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

                  <div className="overview-panels" style={{ marginTop: '1.25rem' }}>
                    <div className="admin-card">
                      <div className="card-header-inline">
                        <h3>Top 5 sản phẩm bán chạy</h3>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setSection('sales')}
                        >
                          Xem bán hàng
                        </button>
                      </div>
                      {!stats.topProducts || stats.topProducts.length === 0 ? (
                        <p className="muted-text">Chưa có dữ liệu bán hàng.</p>
                      ) : (
                        <ul className="low-stock-list">
                          {stats.topProducts.map((tp, idx) => (
                            <li key={tp.productId}>
                              <span>
                                #{idx + 1} {tp.productName} ({tp.unitsSold} sp)
                              </span>
                              <strong>{formatCurrency(tp.revenue)}</strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="admin-card">
                      <div className="card-header-inline">
                        <h3>Doanh thu theo kênh bán</h3>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setSection('finance')}
                        >
                          Mở Kế toán
                        </button>
                      </div>
                      {!stats.revenueByChannel || stats.revenueByChannel.length === 0 ? (
                        <p className="muted-text">Chưa có đơn hàng phát sinh doanh thu.</p>
                      ) : (
                        <ul className="low-stock-list">
                          {stats.revenueByChannel.map((ch) => (
                            <li key={ch.channel}>
                              <span>
                                {ch.channel === 'web'
                                  ? 'Website'
                                  : ch.channel === 'pos'
                                    ? 'Tại quầy (POS)'
                                    : ch.channel === 'social'
                                      ? 'Zalo / Social'
                                      : 'Landing Page'}{' '}
                                ({ch.count} đơn)
                              </span>
                              <strong>{formatCurrency(ch.revenue)}</strong>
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

        {section === 'sales' && (
          <SalesModule
            products={products}
            onProductsChanged={onProductsChanged}
            onNotify={onNotify}
          />
        )}

        {section === 'inventory' && (
          <InventoryModule onProductsChanged={onProductsChanged} onNotify={onNotify} />
        )}

        {section === 'purchasing' && (
          <PurchasingModule
            products={products}
            onProductsChanged={onProductsChanged}
            onNotify={onNotify}
          />
        )}

        {section === 'shipping' && <ShippingModule onNotify={onNotify} />}

        {section === 'finance' && <FinanceModule onNotify={onNotify} />}

        {section === 'crm' && <CrmModule onNotify={onNotify} />}

        {section === 'hr' && <HrModule onNotify={onNotify} />}

        {section === 'coupons' && <CouponsModule onNotify={onNotify} />}

        {section === 'landing' && (
          <LandingPagesPanel onNotify={onNotify} onOpenLandingPage={onOpenLandingPage} />
        )}

        {section === 'masterData' && (
          <MasterDataModule onProductsChanged={onProductsChanged} onNotify={onNotify} />
        )}

        {section === 'accounts' && (
          <div className="admin-section">
            <div className="section-header">
              <div>
                <h2>Tài khoản &amp; Phân quyền hệ thống</h2>
                <p className="muted-text">Quản lý tài khoản đăng nhập website và quyền quản trị</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadAccounts}>
                Làm mới
              </button>
            </div>

            <div className="admin-card">
              {loadingData ? (
                <p className="page-status">Đang tải danh sách tài khoản...</p>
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
                      {accounts.map((u) => (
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
      </div>
    </div>
  );
}
