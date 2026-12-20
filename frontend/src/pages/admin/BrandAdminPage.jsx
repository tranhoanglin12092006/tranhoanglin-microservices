import SimpleCatalogAdmin from "../../components/SimpleCatalogAdmin";
import { brandService } from "../../services/brandService";

export default function BrandAdminPage() {
  return (
    <SimpleCatalogAdmin
      title="Quản lý thương hiệu"
      entityLabel="thương hiệu"
      mode="brand"
      service={brandService}
    />
  );
}
