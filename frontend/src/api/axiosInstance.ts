import axios from "axios";
import { getStoredToken, handleTokenExpiration, isTokenExpired } from "../utils/tokenUtils";

// Create instance
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
});

// 🔐 Add Authorization header dynamically from localStorage
axiosInstance.interceptors.request.use((config) => {
  const token = getStoredToken();
  
  // Check if token is expired before making request
  if (token && isTokenExpired(token)) {
    handleTokenExpiration("/");
    return Promise.reject(new Error("Token expired. Please login again."));
  }
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 🧯 Handle global errors and token expiration
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // If token is expired or unauthorized (401 from backend)
    if (error.response?.status === 401) {
      handleTokenExpiration("/");
      return Promise.reject(new Error("Authentication failed. Please login again."));
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
