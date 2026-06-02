import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Request Interceptor to append the JWT authorization token automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default API;