import { authAPI, cartAPI } from "./axiosConfig";

// --- USER MANAGEMENT ---
export const getAllUsers = async () => {
  const response = await authAPI.get("/users");
  return response.data;
};

export const updateUserStatus = async (id, status) => {
  const response = await authAPI.patch(`/users/${id}/status`, { status });
  return response.data;
};

export const getUserStats = async () => {
  const response = await authAPI.get("/admin/user-stats");
  return response.data.data;
};

// --- SALES REPORT ---
export const getRevenueAnalytics = async () => {
  const response = await cartAPI.get("/admin/revenue");
  return response.data;
};

export const getSalesLogs = async () => {
  const response = await cartAPI.get("/admin/sales-logs");
  return response.data;
};

export const getBestSellers = async () => {
  const response = await cartAPI.get("/admin/best-seller");
  return response.data;
};

export const getMonthlySales = async () => {
  const response = await authAPI.get("/admin/monthly-sales");
  return response.data;
};

export const getFilteredRevenueAnalytics = async (period) => {
  const response = await cartAPI.get(`/admin/revenue-analytics?period=${period}`);
  return response.data;
};

