import { LogOut, Package, Search, ShieldCheck, ShoppingBag, ShoppingCart, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export type ActiveView = 'shop' | 'orders' | 'admin';

interface NavbarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

export function Navbar({
  activeView,
  onChangeView,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenAuth,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand"
          onClick={() => onChangeView('shop')}
        >
          <span className="brand-icon">
            <ShoppingBag size={20} />
          </span>
          <span className="brand-text">DuaDuaShop</span>
        </button>

        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeView !== 'shop') {
                onChangeView('shop');
              }
            }}
            placeholder="Tìm kiếm sản phẩm, danh mục..."
            aria-label="Tìm kiếm sản phẩm"
          />
        </div>

        <nav className="nav-actions">
          <button
            type="button"
            className={`nav-link ${activeView === 'shop' ? 'active' : ''}`}
            onClick={() => onChangeView('shop')}
          >
            Cửa hàng
          </button>

          {user && (
            <button
              type="button"
              className={`nav-link ${activeView === 'orders' ? 'active' : ''}`}
              onClick={() => onChangeView('orders')}
            >
              <Package size={16} />
              <span>Đơn hàng</span>
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              className={`nav-link ${activeView === 'admin' ? 'active' : ''}`}
              onClick={() => onChangeView('admin')}
            >
              <ShieldCheck size={16} />
              <span>Quản trị</span>
            </button>
          )}

          <button
            type="button"
            className="cart-button"
            onClick={onOpenCart}
            aria-label="Mở giỏ hàng"
          >
            <ShoppingCart size={18} />
            <span>Giỏ hàng</span>
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </button>

          {user ? (
            <div className="user-pill">
              <UserIcon size={15} />
              <span className="user-name">{user.name}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  logout();
                  if (activeView !== 'shop') onChangeView('shop');
                }}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              Đăng nhập
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
