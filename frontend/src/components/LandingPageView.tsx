import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { landingPagesApi } from '../services/api';

interface LandingPageViewProps {
  slug: string;
  search: string;
  onBackToShop: () => void;
}

export function LandingPageView({ slug, search, onBackToShop }: LandingPageViewProps) {
  const [renderedHtml, setRenderedHtml] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    landingPagesApi
      .getPublic(slug, search)
      .then((res) => {
        if (!active) return;
        document.title = `${res.landingPage.title} — DuaDuaShop`;
        setRenderedHtml(res.renderedHtml);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Không tải được landing page.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      document.title = 'DuaDuaShop — Cửa hàng trực tuyến';
    };
  }, [slug, search]);

  if (loading) {
    return (
      <div className="landing-loading">
        <p>Đang tải landing page...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="landing-error-wrap">
        <div className="empty-card">
          <h2>Không tìm thấy Landing Page</h2>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={onBackToShop}>
            <ArrowLeft size={16} />
            <span>Quay lại DuaDuaShop</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="landing-viewer">
      <button
        type="button"
        className="landing-back-pill"
        onClick={onBackToShop}
        title="Quay lại cửa hàng DuaDuaShop"
      >
        <ArrowLeft size={14} />
        <span>DuaDuaShop</span>
      </button>

      <iframe
        title={`Landing Page ${slug}`}
        className="landing-iframe"
        srcDoc={renderedHtml}
        sandbox="allow-scripts allow-forms allow-popups allow-top-navigation-by-user-activation"
      />
    </div>
  );
}
