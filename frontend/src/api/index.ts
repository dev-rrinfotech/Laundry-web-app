import axios from "axios";

// ------------------------------------
// Axios instance
// ------------------------------------
export const api = axios.create({
  baseURL: "http://localhost:4000",
  headers: { "Content-Type": "application/json" },
});

// ------------------------------------
// Manual global setter
// ------------------------------------
export function setAuthToken(token?: string) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

// ------------------------------------
// REQUEST INTERCEPTOR
// 1️ Attach token
// 2️ Handle NULL token
// ------------------------------------
api.interceptors.request.use(
  (config) => {
    if (config.skipAuth) {
      return config;
    }
    if (!config.headers.Authorization) {
      const token = localStorage.getItem("authToken");

      // NULL token → session expired
      if (!token) {
        window.dispatchEvent(
          new CustomEvent("auth-expired", {
            detail: {
              reason: "NO_TOKEN",
              message: "Your session has expired. Please login again.",
            },
          })
        );

        // stop request
        return Promise.reject({
          code: "NO_TOKEN",
        });
      }

      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ------------------------------------
// RESPONSE INTERCEPTOR
// 1️ Token expired / invalid (401)
// 2️ Subscription guard (existing)
// ------------------------------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;

    //  TOKEN EXPIRED / INVALID
    if (status === 401) {
      localStorage.removeItem("authToken");
      delete api.defaults.headers.common.Authorization;

      window.dispatchEvent(
        new CustomEvent("auth-expired", {
          detail: {
            reason: "TOKEN_EXPIRED",
            message:
              data?.error ||
              "Your session has expired. Please login again.",
          },
        })
      );
    }

    //  EXISTING SUBSCRIPTION LOGIC (UNCHANGED)
    if (
      data?.code === "SUBSCRIPTION_INACTIVE" ||
      data?.code === "SUBSCRIPTION_EXPIRED"
    ) {
      window.dispatchEvent(
        new CustomEvent("subscription-blocked", {
          detail: {
            code: data.code,
            message:
              data.message ||
              "Your branch subscription is inactive",
          },
        })
      );
    }

    return Promise.reject(error);
  }
);
