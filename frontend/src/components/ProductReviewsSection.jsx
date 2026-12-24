import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { productService } from "../services/productService";
import { readStoredUser } from "./velox/VeloxAuthModal";

function StarRow({ value = 0, size = 16 }) {
  return (
    <span style={{ display: "inline-flex", gap: 2, verticalAlign: "middle" }} aria-label={`${value} sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={n <= Math.round(value) ? "#f59e0b" : "none"}
          stroke={n <= Math.round(value) ? "#f59e0b" : "#d1d5db"}
          strokeWidth="1.8"
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}

export default function ProductReviewsSection({ productId }) {
  const [user] = useState(readStoredUser);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState(user?.fullName || "");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  async function loadReviews() {
    try {
      setLoading(true);
      const data = await productService.getReviews(productId);
      setReviews(Array.isArray(data?.reviews) ? data.reviews : []);
      setAverageRating(Number(data?.averageRating || 0));
      setTotalReviews(Number(data?.totalReviews || 0));
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (productId) loadReviews();
  }, [productId]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!comment.trim()) {
      setMsg({ type: "error", text: "Vui lòng nhập nội dung nhận xét." });
      return;
    }
    if (!authorName.trim()) {
      setMsg({ type: "error", text: "Vui lòng nhập tên của bạn." });
      return;
    }
    try {
      setSubmitting(true);
      setMsg({ type: "", text: "" });
      await productService.createReview(productId, {
        userId: user?.id || null,
        authorName: authorName.trim(),
        rating,
        comment: comment.trim(),
      });
      setComment("");
      setRating(5);
      setMsg({ type: "success", text: "Cảm ơn bạn đã gửi đánh giá!" });
      await loadReviews();
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.data?.message || "Không thể gửi đánh giá lúc này.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reviewId) {
    if (!window.confirm("Bạn có chắc muốn xóa đánh giá này?")) return;
    try {
      await productService.deleteReview(productId, reviewId);
      await loadReviews();
    } catch {
      setMsg({ type: "error", text: "Không thể xóa đánh giá." });
    }
  }

  return (
    <section
      style={{
        marginTop: 48,
        paddingTop: 32,
        borderTop: "1px solid var(--vx-line, #e5e7eb)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <div className="sec-eyebrow">Phản hồi từ khách hàng</div>
          <h2 style={{ margin: "4px 0 0", fontSize: 24, fontWeight: 700 }}>
            Đánh giá &amp; Nhận xét ({totalReviews})
          </h2>
        </div>
        {totalReviews > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "#f9fafb",
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: "10px 16px",
            }}
          >
            <strong className="mono" style={{ fontSize: 22 }}>
              {averageRating.toFixed(1)}
            </strong>
            <div>
              <StarRow value={averageRating} size={15} />
              <div style={{ fontSize: 11.5, color: "#6b7280" }}>
                Trên {totalReviews} lượt đánh giá
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* Form gửi đánh giá */}
        <form
          onSubmit={handleSubmit}
          style={{
            background: "#f9fafb",
            border: "1px solid #e5e7eb",
            borderRadius: 14,
            padding: 20,
            display: "grid",
            gap: 14,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15 }}>Viết đánh giá của bạn</div>

          <div>
            <div style={{ fontSize: 12.5, color: "#52525b", marginBottom: 6 }}>Chọn số sao</div>
            <div style={{ display: "flex", gap: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n} sao`}
                  style={{
                    border: "1px solid #e5e7eb",
                    background: n <= rating ? "#fef3c7" : "#ffffff",
                    borderRadius: 8,
                    padding: "6px 10px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 13,
                    fontWeight: 600,
                    color: n <= rating ? "#b45309" : "#6b7280",
                  }}
                >
                  {n}
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill={n <= rating ? "#f59e0b" : "none"}
                    stroke={n <= rating ? "#f59e0b" : "#9ca3af"}
                    strokeWidth="2"
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Tên hiển thị của bạn *"
            style={{
              height: 40,
              padding: "0 12px",
              borderRadius: 8,
              border: "1px solid #d1d5db",
              background: "#ffffff",
              fontSize: 13.5,
            }}
          />

          <textarea
            rows="3"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận về chất lượng, form dáng, độ êm..."
            style={{
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid #d1d5db",
              background: "#ffffff",
              fontSize: 13.5,
              resize: "vertical",
            }}
          />

          {msg.text && (
            <div
              style={{
                fontSize: 13,
                padding: "8px 12px",
                borderRadius: 8,
                background: msg.type === "error" ? "#fef2f2" : "#f0fdf4",
                color: msg.type === "error" ? "#b91c1c" : "#15803d",
                border: `1px solid ${msg.type === "error" ? "#fecaca" : "#bbf7d0"}`,
              }}
            >
              {msg.text}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
            {submitting ? "Đang gửi..." : "Gửi đánh giá"}
          </button>

          {!user && (
            <div style={{ fontSize: 12, color: "#6b7280" }}>
              Bạn có thể <Link to="/login" style={{ textDecoration: "underline" }}>đăng nhập</Link> để tự động điền tên tài khoản.
            </div>
          )}
        </form>

        {/* Danh sách đánh giá */}
        <div style={{ display: "grid", gap: 14 }}>
          {loading ? (
            <div style={{ color: "#6b7280", fontSize: 14 }}>Đang tải đánh giá...</div>
          ) : reviews.length === 0 ? (
            <div
              style={{
                padding: "28px 20px",
                textAlign: "center",
                border: "1px dashed #d1d5db",
                borderRadius: 14,
                color: "#6b7280",
                fontSize: 14,
              }}
            >
              Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên nhận xét!
            </div>
          ) : (
            reviews.map((rev) => {
              const canDelete =
                user && (user.role === "ADMIN" || (rev.userId && Number(rev.userId) === Number(user.id)));
              return (
                <div
                  key={rev.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                    padding: "16px 18px",
                    background: "#ffffff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 14 }}>{rev.authorName}</strong>
                      <div style={{ marginTop: 2 }}>
                        <StarRow value={rev.rating} size={13} />
                        <span style={{ fontSize: 11.5, color: "#9ca3af", marginLeft: 8 }}>
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleString("vi-VN") : ""}
                        </span>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "#b91c1c",
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "#374151" }}>
                    {rev.comment}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
