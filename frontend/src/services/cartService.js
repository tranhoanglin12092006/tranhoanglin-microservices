import { orderApi } from "./api";

export const cartService = {
  getAll: async () => {
    const response = await orderApi.get("/carts");
    return response.data;
  },
};
