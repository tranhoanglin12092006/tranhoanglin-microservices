import { useEffect, useState } from "react";
import { productService } from "../services/productService";
import { inventoryService } from "../services/inventoryService";
import { extractErrorMessage } from "./SimpleCatalogAdmin";

export default function ProductVariantsManager({ productId, onTotalChanged }) {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [newSize, setNewSize] = useState("");
  const [newStock, setNewStock] = useState("10");

  async function load() {
    if (!productId) return;
    try {
      setLoading(true);
      setErr("");
      const data = await productService.getVariants(productId);
      setVariants(Array.isArray(data) ? data : []);
    } catch {
      setVariants([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [productId]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newSize.trim()) {
      setErr("Vui lòng nhập tên size (VD: 38, 39, 44, M, L...).");
      return;
    }
    try {
      setSaving(true);
      setErr("");
      const created = await productService.createVariant(productId, {
        size: newSize.trim(),
        stockQuantity: Math.max(0, Number(newStock || 0)),
        active: true,
      });
      // Đồng bộ tạo bản ghi tồn kho theo variant_id bên inventory-service (:8084)
      await inventoryService
        .create({
          productId: Number(productId),
          variantId: created?.id ?? null,
          stockQuantity: Math.max(0, Number(newStock || 0)),
          reservedQuantity: 0,
          minThreshold: 2,
        })
        .catch(() => {});
      setNewSize("");
      setNewStock("10");
      await load();
      onTotalChanged?.();
    } catch (error) {
      setErr(extractErrorMessage(error, "Không thể thêm size mới."));
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStock(variant, nextQtyRaw) {
    const nextQty = Math.max(0, Number(nextQtyRaw || 0));
    try {
      setSaving(true);
      setErr("");
      await productService.updateVariant(productId, variant.id, {
        size: variant.size,
        sku: variant.sku,
        price: variant.price,
        stockQuantity: nextQty,
        active: variant.active !== false,
      });
      await load();
      onTotalChanged?.();
    } catch (error) {
      setErr(extractErrorMessage(error, "Không thể cập nhật tồn kho size."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(variantId) {
    if (!window.confirm("Bạn có chắc muốn xóa size này?")) return;
    try {
      setSaving(true);
      setErr("");
      await productService.removeVariant(productId, variantId);
      await load();
      onTotalChanged?.();
    } catch (error) {
      setErr(extractErrorMessage(error, "Không thể xóa size."));
    } finally {
      setSaving(false);
    }
  }

  const totalStock = variants.reduce((s, v) => s + Number(v.stockQuantity || 0), 0);

  return (
    <div
      style={{
        marginTop: 14,
        padding: "14px 16px",
        borderRadius: 12,
        border: "1px solid var(--ad-line, #e4e4e7)",
        background: "var(--ad-bg, #fafafa)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 10,
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <div>
          <strong style={{ fontSize: 13.5 }}>Quản lý Size / Biến thể (product_variants)</strong>
          <div style={{ fontSize: 11.5, color: "var(--ad-muted, #71717a)" }}>
            Tổng tồn tất cả size: <span className="mono">{totalStock}</span> sản phẩm
          </div>
        </div>
      </div>

      {err && (
        <div className="alert alert-error" style={{ marginBottom: 10, padding: "8px 10px", fontSize: 12.5 }}>
          {err}
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: 12.5, color: "var(--ad-muted, #71717a)" }}>Đang tải danh sách size...</div>
      ) : (
        <div style={{ display: "grid", gap: 6, marginBottom: 12 }}>
          {variants.length === 0 ? (
            <div style={{ fontSize: 12.5, color: "var(--ad-muted, #71717a)" }}>
              Chưa có size nào. Thêm size đầu tiên bên dưới.
            </div>
          ) : (
            variants.map((v) => (
              <div
                key={v.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "74px 1fr 90px auto",
                  gap: 8,
                  alignItems: "center",
                  background: "#ffffff",
                  border: "1px solid var(--ad-line, #e4e4e7)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: 12.5,
                }}
              >
                <strong className="mono">Size {v.size}</strong>
                <span className="mono" style={{ color: "#71717a", fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {v.sku || `#${v.id}`}
                </span>
                <input
                  type="number"
                  min="0"
                  defaultValue={v.stockQuantity ?? 0}
                  onBlur={(e) => {
                    if (Number(e.target.value) !== Number(v.stockQuantity ?? 0)) {
                      handleUpdateStock(v, e.target.value);
                    }
                  }}
                  style={{
                    height: 30,
                    padding: "0 8px",
                    borderRadius: 6,
                    border: "1px solid var(--ad-line-strong, #d4d4d8)",
                    fontFamily: "var(--ad-mono, monospace)",
                    fontSize: 12,
                  }}
                  aria-label={`Tồn kho size ${v.size}`}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={saving}
                  onClick={() => handleDelete(v.id)}
                  style={{ padding: "4px 8px", fontSize: 11.5 }}
                >
                  Xóa
                </button>
              </div>
            ))
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input
          type="text"
          value={newSize}
          onChange={(e) => setNewSize(e.target.value)}
          placeholder="Size mới (VD: 44)"
          style={{ flex: 1, minWidth: 120, height: 34, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ad-line-strong, #d4d4d8)", fontSize: 12.5 }}
        />
        <input
          type="number"
          min="0"
          value={newStock}
          onChange={(e) => setNewStock(e.target.value)}
          placeholder="SL tồn"
          style={{ width: 88, height: 34, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ad-line-strong, #d4d4d8)", fontSize: 12.5 }}
        />
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={saving}
          onClick={handleAdd}
          style={{ height: 34 }}
        >
          + Thêm size
        </button>
      </div>
    </div>
  );
}
