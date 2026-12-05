import { productApi } from "./api";

export const categoryService = {
  getAll: async () => {
    const response = await productApi.get("/categories");
    return response.data;
  },
};
