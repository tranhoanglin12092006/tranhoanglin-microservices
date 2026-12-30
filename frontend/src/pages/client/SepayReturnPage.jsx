import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { paymentService } from "../../services/paymentService";
import { formatCurrency } from "../../components/ProductCard";

export default function SepayReturnPage() {
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(location.search);
    if (!params.get("invoice") && !params.get("orderId")) {
      setError("Không tìm thấy thông tin giao dịch từ SePay.");
      setLoading(false);
      return undefined;
    }

    paymentService
      .confirmSepayReturn(location.search)
      .then((data) => {
        if (!active) return;
        setResult(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Không thể xác nhận kết quả thanh toán với Payment Service (:8085)."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [location.search]);

  const isSuccess = Boolean(result?.success);

  return (
    <div style={{ maxWidth: 680, margin: "48px auto", padding: "0 20px" }}>
      <div
        style={{
          background: "#fff",
          border: "1px solid var(--vx-line, #e5e5e5)",
          borderRadius: 16,
          padding: "36px 32px",
          boxShadow: "0 12px 32px rgba(0,0,0,0.05)",
          textAlign: "center",
        }}
      >
        {loading ? (
          <>
            <div
              style={{
                width: 56,
                height: 56,
                margin: "0 auto 18px",
                borderRadius: "50%",
                border: "3px solid #e5e7eb",
                borderTopColor: "#111",
                animation: "spin 0.9s linear infinite",
              }}
            />
            <h1 style={{ fontSize: 22, marginBottom: 8 }}>Đang xác nhận giao dịch SePay...</h1>
            <p style={{ color: "#666", fontSize: 14 }}>
              Vui lòng chờ trong giây lát khi hệ thống cập nhật trạng thái đơn hàng.
            </p>
          </>
        ) : error ? (
          <>
            <div
              style={{
                width: 60,
                height: 60,
                margin: "0 auto 18px",
                borderRadius: "50%",
                background: "#fee2e2",
                color: "#b91c1c",
                display: "grid",
                placeItems: "center",
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              !
            </div>
            <h1 style={{ fontSize: 22, marginBottom: 8 }}>Không xác nhận được thanh toán</h1>
            <p style={{ color: "#666", fontSize: 14, marginBottom: 24 }}>{error}</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/profile" className="btn btn-primary btn-sm">
                Xem lịch sử đơn hàng
              </Link>
              <Link to="/" className="btn btn-outline btn-sm">
                Về trang chủ
              </Link>
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                width: 64,
                height: 64,
                margin: "0 auto 18px",
                borderRadius: "50%",
                background: isSuccess ? "#dcfce7" : "#fee2e2",
                color: isSuccess ? "#15803d" : "#b91c1c",
                display: "grid",
                placeItems: "center",
                fontSize: 30,
                fontWeight: 700,
              }}
            >
              {isSuccess ? "✓" : "✕"}
            </div>
            <h1 style={{ fontSize: 24, marginBottom: 8 }}>
              {isSuccess ? "Thanh toán SePay thành công" : "Thanh toán SePay chưa hoàn tất"}
            </h1>
            <p style={{ color: "#555", fontSize: 14, marginBottom: 24 }}>{result?.message}</p>

            <div
              style={{
                textAlign: "left",
                background: "#f8fafc",
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: "16px 20px",
                marginBottom: 26,
                display: "grid",
                gap: 10,
                fontSize: 14,
              }}
            >
              {result?.orderId && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Mã đơn hàng</span>
                  <strong className="mono">#{result.orderId}</strong>
                </div>
              )}
              {result?.invoice && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Mã hóa đơn SePay</span>
                  <span className="mono" style={{ fontSize: 13 }}>{result.invoice}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Số tiền</span>
                <strong className="mono">{formatCurrency(result?.amount || 0)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Trạng thái</span>
                <strong>{result?.status}</strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              {result?.orderId && (
                <Link to={`/orders/${result.orderId}`} className="btn btn-primary btn-sm">
                  Xem chi tiết đơn hàng
                </Link>
              )}
              <Link to="/profile" className="btn btn-outline btn-sm">
                Lịch sử đơn hàng
              </Link>
              <Link to="/products" className="btn btn-outline btn-sm">
                Tiếp tục mua sắm
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
