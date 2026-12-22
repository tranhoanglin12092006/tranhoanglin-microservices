import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { newsService } from "../../services/newsService";

function formatDate(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleDateString("vi-VN");
}

export default function NewsDetailPage() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
        const [detail, all] = await Promise.all([
          newsService.getById(id, true),
          newsService.getAll(true).catch(() => []),
        ]);
        if (!mounted) return;
        setArticle(detail);
        if (Array.isArray(all) && detail) {
          setRelated(
            all.filter((n) => Number(n.id) !== Number(detail.id)).slice(0, 3)
          );
        }
      } catch (err) {
        if (mounted) {
          setError(err.response?.data?.message || "Không tìm thấy bài viết.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <div className="state-box">Đang tải bài viết...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!article) return null;

  const paragraphs = String(article.content || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="news-detail-page">
      <div className="pd-topbar">
        <Link to="/news" className="btn btn-outline btn-sm">
          &larr; Quay lại Tin tức
        </Link>
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>/</span>
          <Link to="/news">Tin tức</Link>
          <span>/</span>
          <strong>{article.category || "Bài viết"}</strong>
        </nav>
      </div>

      <article className="news-article">
        <div className="news-meta" style={{ justifyContent: "center" }}>
          <span className="news-pill">{article.category || "Tin tức"}</span>
          <span>{formatDate(article.createdAt)}</span>
          <span>·</span>
          <span>Bởi {article.author || "VÉLOX Editorial"}</span>
          <span>·</span>
          <span className="mono">{article.views ?? 0} lượt xem</span>
        </div>

        <h1 className="news-article-title">{article.title}</h1>
        {article.summary && <p className="news-article-summary">{article.summary}</p>}

        {article.thumbnailUrl && (
          <div className="news-article-cover">
            <img src={article.thumbnailUrl} alt={article.title} />
          </div>
        )}

        <div className="news-article-content">
          {paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      </article>

      {related.length > 0 && (
        <section className="pd-related">
          <div className="pd-related-head">
            <div>
              <div className="sec-kicker">Đọc tiếp</div>
              <h2 className="pd-related-title">Bài viết khác</h2>
            </div>
            <Link to="/news" className="btn btn-outline btn-sm">
              Xem tất cả &rarr;
            </Link>
          </div>
          <div className="news-grid">
            {related.map((item) => (
              <Link key={item.id} to={`/news/${item.id}`} className="news-card">
                <div className="news-card-img">
                  {item.thumbnailUrl ? (
                    <img src={item.thumbnailUrl} alt={item.title} />
                  ) : (
                    <div className="news-img-fallback">VÉLOX</div>
                  )}
                </div>
                <div className="news-card-body">
                  <div className="news-meta">
                    <span className="news-pill">{item.category || "Tin tức"}</span>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
