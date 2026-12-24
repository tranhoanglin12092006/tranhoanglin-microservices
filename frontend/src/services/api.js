import axios from "axios";

export const productApi = axios.create({
  baseURL: import.meta.env.VITE_PRODUCT_API_URL,
  timeout: 10000,
});

export const orderApi = axios.create({
  baseURL: import.meta.env.VITE_ORDER_API_URL,
  timeout: 10000,
});

export const userApi = axios.create({
  baseURL: import.meta.env.VITE_USER_API_URL || import.meta.env.VITE_CUSTOMER_API_URL,
  timeout: 10000,
});

export const customerApi = userApi;

export const inventoryApi = axios.create({
  baseURL: import.meta.env.VITE_INVENTORY_API_URL,
  timeout: 10000,
});

export const paymentApi = axios.create({
  baseURL: import.meta.env.VITE_PAYMENT_API_URL,
  timeout: 10000,
});

export const employeeApi = userApi;

export const promotionApi = axios.create({
  baseURL: import.meta.env.VITE_PROMOTION_API_URL,
  timeout: 10000,
});

export const notificationApi = axios.create({
  baseURL: import.meta.env.VITE_NOTIFICATION_API_URL,
  timeout: 10000,
});

// Tự động gắn JWT Bearer Token từ localStorage (velox_user.token) vào mọi request API
function attachJwtInterceptor(instance) {
  instance.interceptors.request.use((config) => {
    try {
      const raw = localStorage.getItem("velox_user");
      const user = raw ? JSON.parse(raw) : null;
      if (user?.token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {
      // ignore invalid JSON
    }
    return config;
  });
}

[
  productApi,
  orderApi,
  userApi,
  inventoryApi,
  paymentApi,
  promotionApi,
  notificationApi,
].forEach(attachJwtInterceptor);
