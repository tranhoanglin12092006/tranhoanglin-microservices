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

// Tự động thử lại (Retry) cho request GET an toàn khi gặp lỗi mạng tạm thời / 502 / 503 / 504
const RETRY_STATUSES = new Set([502, 503, 504]);
const MAX_GET_RETRIES = 2;

function attachRetryInterceptor(instance) {
  instance.interceptors.response.use(
    (res) => res,
    async (error) => {
      const cfg = error?.config;
      if (!cfg) return Promise.reject(error);

      const method = String(cfg.method || "get").toLowerCase();
      const status = error?.response?.status;
      const isTransient = !error?.response || RETRY_STATUSES.has(status);
      if (method !== "get" || !isTransient) {
        return Promise.reject(error);
      }

      cfg.__retryCount = Number(cfg.__retryCount || 0);
      if (cfg.__retryCount >= MAX_GET_RETRIES) {
        return Promise.reject(error);
      }

      cfg.__retryCount += 1;
      const delayMs = 400 * Math.pow(2, cfg.__retryCount - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return instance.request(cfg);
    }
  );
}

[
  productApi,
  orderApi,
  userApi,
  inventoryApi,
  paymentApi,
  promotionApi,
  notificationApi,
].forEach((api) => {
  attachJwtInterceptor(api);
  attachRetryInterceptor(api);
});
