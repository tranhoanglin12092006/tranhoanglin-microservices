import { employeeApi } from "./api";

export const employeeService = {
  getAll: async () => (await employeeApi.get("/employees")).data,
  getById: async (id) => (await employeeApi.get(`/employees/${id}`)).data,
  create: async (data) => (await employeeApi.post("/employees", data)).data,
  update: async (id, data) => (await employeeApi.put(`/employees/${id}`, data)).data,
  remove: async (id) => {
    await employeeApi.delete(`/employees/${id}`);
  },
};
