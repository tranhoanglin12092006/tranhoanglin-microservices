import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { newsService } from "../../services/newsService";

function formatDate(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleDateString("vi-VN");
}

export default function NewsListPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const data = await newsService.getAll(true);
        if (mounted) setArticles(Array.isArray(data) ? data : []);
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Không thể tải tin tức từ Product Service (:8081)."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set();
    articles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return ["ALL", ...Array.from(set)];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return articles.filter((a) => {
      if (categoryFilter !== "ALL" && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (a.title || "").toLowerCase().includes(q) ||
        (a.summary || "").toLowerCase().includes(q) ||
        (a.category || "").toLowerCase().includes(q)
      );
    });
  }, [articles, categoryFilter, keyword]);

  const featured = filtered[0] || null;
  const rest = filtered.slice(1);

  return (
    <div className="news-page">
      <div className="news-head">
        <div>
          <div className="sec-kicker">
            <span className="sec-kicker-num">01</span>
            <span>Dữ liệu thật · Product Service (:8081)</span>
          </div>
          <h1 className="news-title">Tin tức &amp; Cẩm nang</h1>
          <p className="news-sub">
            Cập nhật công nghệ giày chạy, mẹo luyện tập và tin mới nhất từ VÉLOX STUDIO.
          </p>
        </div>
        <span className="news-count mono">{filtered.length} bài viết</span>
      </div>

      <div className="news-toolbar">
        <div className="news-cats" role="tablist">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`news-cat-btn${categoryFilter === cat ? " active" : ""}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat === "ALL" ? "Tất cả" : cat}
            </button>
          ))}
        </div>
        <div style={{ position: "relative", minWidth: 260 }}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: 0.5, pointerEvents: "none" }}
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="text"
            className="news-search"
            style={{ width: "100%", paddingLeft: 34, paddingRight: keyword ? 30 : 12, height: 38 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm tiêu đề hoặc nội dung..."
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword("")}
              aria-label="Xóa từ khóa"
              style={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%)",
                border: "none",
                background: "transparent",
                color: "var(--ink-muted)",
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="state-box">Đang tải danh sách tin tức...</div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="prof-empty">Chưa có bài viết phù hợp.</div>
      ) : (
        <>
          {featured && (
            <Link to={`/news/${featured.id}`} className="news-hero">
              <div className="news-hero-img">
                {featured.thumbnailUrl ? (
                  <img src={featured.thumbnailUrl} alt={featured.title} />
                ) : (
                  <div className="news-img-fallback">VÉLOX</div>
                )}
              </div>
              <div className="news-hero-body">
                <div className="news-meta">
                  <span className="news-pill">{featured.category || "Tin tức"}</span>
                  <span>{formatDate(featured.createdAt)}</span>
                  <span>·</span>
                  <span className="mono">{featured.views ?? 0} lượt xem</span>
                </div>
                <h2>{featured.title}</h2>
                <p>{featured.summary}</p>
                <div className="news-hero-foot">
                  <span>Bởi {featured.author || "VÉLOX Editorial"}</span>
                  <span className="news-read-more">Đọc bài viết &rarr;</span>
                </div>
              </div>
            </Link>
          )}

          {rest.length > 0 && (
            <div className="news-grid">
              {rest.map((item) => (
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
                    <div className="news-card-foot">
                      <span>{item.author || "VÉLOX Editorial"}</span>
                      <span className="mono">{item.views ?? 0} xem</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
