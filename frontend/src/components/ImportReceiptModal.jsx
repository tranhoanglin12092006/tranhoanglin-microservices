import { useEffect, useMemo, useState } from "react";
import { inventoryService } from "../services/inventoryService";
import { productService } from "../services/productService";
import { formatCurrency } from "./ProductCard";
import { extractErrorMessage } from "./SimpleCatalogAdmin";

function makeEmptyRow() {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: "",
    variantId: "",
    size: "",
    color: "",
    colorHex: "#111827",
    quantity: 1,
    unitCost: 0,
  };
}

export default function ImportReceiptModal({
  open,
  onClose,
  suppliers = [],
  products = [],
  variantsByProduct = {},
  onCreated,
}) {
  const [supplierId, setSupplierId] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState([makeEmptyRow()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setCode("");
    setNote("");
    setSupplierId(suppliers[0]?.id ? String(suppliers[0].id) : "");
    setRows([makeEmptyRow()]);
  }, [open, suppliers]);

  const { totalQty, totalAmount } = useMemo(() => {
    let q = 0;
    let amt = 0;
    for (const r of rows) {
      const qty = Math.max(0, Number(r.quantity || 0));
      const cost = Math.max(0, Number(r.unitCost || 0));
      q += qty;
      amt += qty * cost;
    }
    return { totalQty: q, totalAmount: amt };
  }, [rows]);

  if (!open) return null;

  const updateRow = (key, patch) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  };

  const handleProductChange = (key, productId) => {
    const prod = products.find((p) => Number(p.id) === Number(productId));
    const vars = variantsByProduct[Number(productId)] || [];
    const firstVar = vars[0] || null;
    updateRow(key, {
      productId,
      variantId: firstVar ? String(firstVar.id) : "",
      size: firstVar ? firstVar.size : "",
      color: firstVar?.color || prod?.colorName || "",
      colorHex: firstVar?.colorHex || prod?.swatchHex || "#111827",
      unitCost: prod?.price ? Math.round(Number(prod.price) * 0.7) : 0,
    });
  };

  const handleVariantChange = (key, productId, variantId) => {
    const vars = variantsByProduct[Number(productId)] || [];
    const prod = products.find((p) => Number(p.id) === Number(productId));
    const v = vars.find((x) => Number(x.id) === Number(variantId));
    updateRow(key, {
      variantId,
      size: v ? v.size : "",
      color: v?.color || prod?.colorName || "",
      colorHex: v?.colorHex || prod?.swatchHex || "#111827",
    });
  };

  const handleRemoveRow = (key) => {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.key !== key)));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const validRows = rows.filter((r) => r.productId && Number(r.quantity) > 0);
    if (validRows.length === 0) {
      setError("Vui lòng chọn ít nhất 1 sản phẩm và nhập số lượng > 0.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        code: code.trim() || undefined,
        supplierId: supplierId ? Number(supplierId) : null,
        note: note.trim() || undefined,
        items: validRows.map((r) => {
          const prod = products.find((p) => Number(p.id) === Number(r.productId));
          return {
            productId: Number(r.productId),
            productName: prod?.name || `Sản phẩm #${r.productId}`,
            variantId: r.variantId ? Number(r.variantId) : null,
            size: r.size || null,
            quantity: Number(r.quantity),
            unitCost: Number(r.unitCost || 0),
          };
        }),
      };

      const created = await inventoryService.createImportReceipt(payload);

      // Đồng bộ cộng tồn kho trực tiếp vào từng size trong bảng product_variants (:8081)
      for (const r of validRows) {
        if (!r.variantId) continue;
        const vars = variantsByProduct[Number(r.productId)] || [];
        const v = vars.find((x) => Number(x.id) === Number(r.variantId));
        if (!v) continue;
        try {
          await productService.updateVariant(Number(r.productId), Number(r.variantId), {
            size: v.size,
            color: r.color || v.color,
            colorHex: r.colorHex || v.colorHex,
            sku: v.sku,
            price: v.price,
            stockQuantity: Number(v.stockQuantity || 0) + Number(r.quantity),
            active: v.active !== false,
          });
        } catch {
          // vẫn giữ phiếu nhập thành công nếu 1 variant lỗi mạng tạm thời
        }
      }

      onCreated?.(created);
      onClose?.();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tạo phiếu nhập kho."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ad-modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="ad-modal"
        style={{ width: "min(920px, 96vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ad-modal-head">
          <h2>Tạo phiếu nhập kho (nhiều sản phẩm &amp; size)</h2>
          <button type="button" className="ad-modal-close" onClick={onClose} aria-label="Đóng">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form id="importReceiptForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
          {error && <div className="alert alert-error">{error}</div>}

          <div className="ad-form-row-2">
            <div className="form-group">
              <label>Nhà cung cấp</label>
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">-- Chọn nhà cung cấp --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Mã phiếu (bỏ trống tự sinh)</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: PNK-2026-001"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Ghi chú nhập kho</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Nhập lô giày chạy bộ tháng 12..."
            />
          </div>

          {/* Bảng nhiều dòng sản phẩm & size */}
          <div style={{ border: "1px solid var(--ad-line)", borderRadius: 12, overflow: "hidden" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 14px",
                background: "var(--ad-bg)",
                borderBottom: "1px solid var(--ad-line)",
              }}
            >
              <strong style={{ fontSize: 13 }}>
                Danh sách sản phẩm nhập ({rows.length} dòng)
              </strong>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setRows((prev) => [...prev, makeEmptyRow()])}
              >
                + Thêm dòng
              </button>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ minWidth: 210 }}>Sản phẩm</th>
                    <th style={{ width: 130 }}>Size EU</th>
                    <th style={{ minWidth: 135 }}>Màu sắc</th>
                    <th style={{ width: 90 }}>Số lượng</th>
                    <th style={{ width: 140 }}>Đơn giá nhập (₫)</th>
                    <th className="num-col" style={{ width: 125 }}>Thành tiền</th>
                    <th style={{ width: 64 }} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const vars = row.productId ? variantsByProduct[Number(row.productId)] || [] : [];
                    const lineTotal = Math.max(0, Number(row.quantity || 0)) * Math.max(0, Number(row.unitCost || 0));
                    return (
                      <tr key={row.key}>
                        <td>
                          <select
                            value={row.productId}
                            onChange={(e) => handleProductChange(row.key, e.target.value)}
                            required
                            style={{ width: "100%", height: 34 }}
                          >
                            <option value="">-- Chọn sản phẩm --</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                #{p.id} · {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {vars.length > 0 ? (
                            <select
                              value={row.variantId}
                              onChange={(e) => handleVariantChange(row.key, row.productId, e.target.value)}
                              style={{ width: "100%", height: 34 }}
                            >
                              {vars.map((v) => (
                                <option key={v.id} value={v.id}>
                                  Size {v.size} (tồn {v.stockQuantity ?? 0})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={row.size}
                              onChange={(e) => updateRow(row.key, { size: e.target.value })}
                              placeholder="VD: 41"
                              style={{ width: "100%", height: 34 }}
                            />
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: "50%",
                                background: row.colorHex || "#94a3b8",
                                border: "1px solid rgba(0,0,0,0.18)",
                                flexShrink: 0,
                              }}
                              title={row.colorHex || ""}
                            />
                            <input
                              type="text"
                              value={row.color || ""}
                              onChange={(e) => updateRow(row.key, { color: e.target.value })}
                              placeholder="VD: Kem"
                              style={{ width: "100%", height: 34, fontSize: 12.5 }}
                            />
                          </div>
                        </td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            required
                            value={row.quantity}
                            onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                            style={{ width: "100%", height: 34 }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="1000"
                            value={row.unitCost}
                            onChange={(e) => updateRow(row.key, { unitCost: e.target.value })}
                            style={{ width: "100%", height: 34 }}
                          />
                        </td>
                        <td className="num-col mono-cell" style={{ fontWeight: 600 }}>
                          {formatCurrency(lineTotal)}
                        </td>
                        <td className="num-col">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={rows.length <= 1}
                            onClick={() => handleRemoveRow(row.key)}
                            style={{ padding: "4px 8px" }}
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 24,
                padding: "12px 16px",
                background: "var(--ad-bg)",
                borderTop: "1px solid var(--ad-line)",
                fontSize: 13.5,
              }}
            >
              <span>
                Tổng số lượng: <strong className="mono">{totalQty}</strong>
              </span>
              <span>
                Tổng tiền nhập: <strong className="mono">{formatCurrency(totalAmount)}</strong>
              </span>
            </div>
          </div>
        </form>

        <div className="ad-modal-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" form="importReceiptForm" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu phiếu nhập..." : "Xác nhận nhập kho"}
          </button>
        </div>
      </div>
    </div>
  );
}
