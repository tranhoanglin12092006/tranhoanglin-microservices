import SimpleCatalogAdmin from "../../components/SimpleCatalogAdmin";
import { categoryService } from "../../services/categoryService";

export default function CategoryAdminPage() {
  return (
    <SimpleCatalogAdmin
      title="Quản lý loại sản phẩm"
      entityLabel="loại sản phẩm"
      mode="category"
      service={categoryService}
    />
  );
}
