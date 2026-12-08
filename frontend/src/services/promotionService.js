import { promotionApi } from "./api";

export const promotionService = {
  getAll: async () => (await promotionApi.get("/promotions")).data,
  create: async (data) => (await promotionApi.post("/promotions", data)).data,
  update: async (id, data) => (await promotionApi.put(`/promotions/${id}`, data)).data,
  remove: async (id) => {
    await promotionApi.delete(`/promotions/${id}`);
  },
  apply: async (data) => (await promotionApi.post("/promotions/apply", data)).data,
};
