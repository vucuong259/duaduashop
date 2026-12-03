import { useCallback, useEffect, useState } from 'react';
import { AdminView } from './components/AdminView';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { LandingPageView } from './components/LandingPageView';
import { ActiveView, Navbar } from './components/Navbar';
import { OrdersView } from './components/OrdersView';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { productsApi } from './services/api';
import { Product } from './types';

function getLandingRoute(): { slug: string; search: string } | null {
  if (typeof window === 'undefined') return null;
  if (window.location.pathname.startsWith('/lp/')) {
    const slug = decodeURIComponent(
      window.location.pathname.slice('/lp/'.length).replace(/\/+$/, '')
    );
    if (slug) {
      return { slug, search: window.location.search };
    }
  }
  return null;
}

function getInitialView(): ActiveView {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    return 'admin';
  }
  return 'shop';
}

function StorefrontApp() {
  const [landingRoute, setLandingRoute] = useState<{ slug: string; search: string } | null>(
    getLandingRoute
  );
  const [activeView, setActiveView] = useState<ActiveView>(getInitialView);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [checkoutOpen, setCheckoutOpen] = useState<boolean>(false);
  const [authOpen, setAuthOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const navigateView = useCallback((view: ActiveView) => {
    setLandingRoute(null);
    setActiveView(view);
    const targetPath = view === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  const navigateToLanding = useCallback((slug: string, queryString = '') => {
    const qs = queryString ? (queryString.startsWith('?') ? queryString : `?${queryString}`) : '';
    const targetUrl = `/lp/${encodeURIComponent(slug)}${qs}`;
    window.history.pushState(null, '', targetUrl);
    setLandingRoute({ slug, search: qs });
  }, []);

  useEffect(() => {
    function handlePopState() {
      setLandingRoute(getLandingRoute());
      setActiveView(getInitialView());
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        productsApi.list({
          search: searchQuery.trim() || undefined,
          category: selectedCategory,
          sort: sortBy,
        }),
        productsApi.categories(),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách sản phẩm.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  }, []);

  if (landingRoute) {
    return (
      <LandingPageView
        slug={landingRoute.slug}
        search={landingRoute.search}
        onBackToShop={() => navigateView('shop')}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onChangeView={navigateView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="container main-content">
        {activeView === 'shop' && (
          <>
            <section className="hero-banner">
              <div className="hero-content">
                <span className="hero-eyebrow">Ưu đãi hôm nay</span>
                <h1>Mua sắm thông minh, giao nhanh toàn quốc</h1>
                <p>
                  Khám phá các sản phẩm công nghệ, thời trang và gia dụng chọn lọc với giá tốt và
                  miễn phí vận chuyển cho đơn từ 1.000.000đ.
                </p>
              </div>
            </section>

            <section className="toolbar">
              <div className="category-pills" role="tablist" aria-label="Danh mục sản phẩm">
                <button
                  type="button"
                  className={selectedCategory === 'all' ? 'active' : ''}
                  onClick={() => setSelectedCategory('all')}
                >
                  Tất cả
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={selectedCategory === cat ? 'active' : ''}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="sort-control">
                <label htmlFor="sort-select">Sắp xếp:</label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Mới nhất</option>
                  <option value="price_asc">Giá: Thấp đến cao</option>
                  <option value="price_desc">Giá: Cao đến thấp</option>
                  <option value="rating">Đánh giá cao</option>
                </select>
              </div>
            </section>

            {loading ? (
              <div className="page-status">Đang tải sản phẩm...</div>
            ) : error ? (
              <div className="alert alert-error">
                {error} — Hãy đảm bảo backend đang chạy tại cổng 4000.
              </div>
            ) : products.length === 0 ? (
              <div className="empty-card">
                <h3>Không tìm thấy sản phẩm phù hợp</h3>
                <p>Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác.</p>
              </div>
            ) : (
              <section className="product-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={setSelectedProduct}
                    onAddedToCart={(name) => showToast(`Đã thêm "${name}" vào giỏ hàng`)}
                  />
                ))}
              </section>
            )}
          </>
        )}

        {activeView === 'orders' && <OrdersView onOrderCancelled={fetchProducts} />}

        {activeView === 'admin' && (
          <AdminView
            products={products}
            onProductsChanged={fetchProducts}
            onExitAdmin={() => navigateView('shop')}
            onOpenAuth={() => setAuthOpen(true)}
            onNotify={showToast}
            onOpenLandingPage={navigateToLanding}
          />
        )}
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} DuaDuaShop — Node.js TypeScript & React</span>
          <span>Hỗ trợ COD & Chuyển khoản</span>
        </div>
      </footer>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddedToCart={(name) => showToast(`Đã thêm "${name}" vào giỏ hàng`)}
        onReviewSubmitted={fetchProducts}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={() => {
          fetchProducts();
        }}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <StorefrontApp />
      </CartProvider>
    </AuthProvider>
  );
}
