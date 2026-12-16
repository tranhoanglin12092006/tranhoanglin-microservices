export default function PaginationBar({ page, totalPages, totalElements, unitLabel = "mục", onPageChange }) {
  return (
    <div className="pagination-bar">
      <span className="tabular">
        Trang {totalPages === 0 ? 0 : page + 1} / {totalPages} · Tổng {totalElements} {unitLabel}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          Trước
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Sau
        </button>
      </div>
    </div>
  );
}
