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
};
