import { inventoryApi } from "./api";

export const inventoryService = {
  getAll: async () => (await inventoryApi.get("/inventories")).data,
  getByProductId: async (productId) => (await inventoryApi.get(`/inventories/product/${productId}`)).data,
  create: async (data) => (await inventoryApi.post("/inventories", data)).data,
  update: async (id, data) => (await inventoryApi.put(`/inventories/${id}`, data)).data,
  remove: async (id) => {
    await inventoryApi.delete(`/inventories/${id}`);
  },
  getTransactions: async () => (await inventoryApi.get("/inventory-transactions")).data,
  createTransaction: async (data) => (await inventoryApi.post("/inventory-transactions", data)).data,
  getSuppliers: async () => (await inventoryApi.get("/suppliers")).data,
  createSupplier: async (data) => (await inventoryApi.post("/suppliers", data)).data,
  updateSupplier: async (id, data) => (await inventoryApi.put(`/suppliers/${id}`, data)).data,
  removeSupplier: async (id) => {
    await inventoryApi.delete(`/suppliers/${id}`);
  },
  getImportReceipts: async () => (await inventoryApi.get("/import-receipts")).data,
  createImportReceipt: async (data) => (await inventoryApi.post("/import-receipts", data)).data,
  removeImportReceipt: async (id) => {
    await inventoryApi.delete(`/import-receipts/${id}`);
  },
};
