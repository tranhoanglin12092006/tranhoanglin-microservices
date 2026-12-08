import axios from "axios";

export const productApi = axios.create({
  baseURL: import.meta.env.VITE_PRODUCT_API_URL,
  timeout: 10000,
});

export const orderApi = axios.create({
  baseURL: import.meta.env.VITE_ORDER_API_URL,
  timeout: 10000,
});

export const customerApi = axios.create({
  baseURL: import.meta.env.VITE_CUSTOMER_API_URL,
  timeout: 10000,
});

export const inventoryApi = axios.create({
  baseURL: import.meta.env.VITE_INVENTORY_API_URL,
  timeout: 10000,
});

export const paymentApi = axios.create({
  baseURL: import.meta.env.VITE_PAYMENT_API_URL,
  timeout: 10000,
});

export const employeeApi = axios.create({
  baseURL: import.meta.env.VITE_EMPLOYEE_API_URL,
  timeout: 10000,
});

export const promotionApi = axios.create({
  baseURL: import.meta.env.VITE_PROMOTION_API_URL,
  timeout: 10000,
});

export const notificationApi = axios.create({
  baseURL: import.meta.env.VITE_NOTIFICATION_API_URL,
  timeout: 10000,
});
