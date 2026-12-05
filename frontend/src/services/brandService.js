import { productApi } from "./api";

export const brandService = {
  getAll: async () => {
    const response = await productApi.get("/brands");
    return response.data;
  },
};
