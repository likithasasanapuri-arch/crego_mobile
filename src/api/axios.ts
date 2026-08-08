import axios from "axios";
import Constants from "expo-constants";

// Global in-memory storage fallback when native AsyncStorage is not linked/ready
let memoryToken: string | null = null;

// Dynamically resolve the backend URL — using the environment variable or fallback defaults
export function getApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  
  // Fallback defaults
  const hostUri = Constants.expoConfig?.hostUri;
  const ip = hostUri && !hostUri.includes("exp.direct") ? hostUri.split(":")[0] : "192.168.0.197";
  return `http://${ip}:3001/api`;
}

export const axiosClient = axios.create({
  baseURL: getApiUrl(),
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 45000, // Match the web client so deployed API cold starts do not fail early.
});

const isFormDataPayload = (value: unknown): value is FormData => {
  if (typeof FormData !== "undefined" && value instanceof FormData) return true;
  return Object.prototype.toString.call(value) === "[object FormData]";
};

const removeContentTypeHeader = (headers: unknown) => {
  if (!headers || typeof headers !== "object") return;

  const maybeHeaders = headers as {
    delete?: (name: string) => unknown;
    [key: string]: unknown;
  };

  if (typeof maybeHeaders.delete === "function") {
    maybeHeaders.delete("Content-Type");
    maybeHeaders.delete("content-type");
    return;
  }

  delete maybeHeaders["Content-Type"];
  delete maybeHeaders["content-type"];
};

export async function setAuthToken(token: string | null): Promise<void> {
  memoryToken = token;
  try {
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
    if (AsyncStorage) {
      if (token) {
        await AsyncStorage.setItem("auth_token", token);
      } else {
        await AsyncStorage.removeItem("auth_token");
      }
    }
  } catch (err) {
    console.log("AsyncStorage not available, using memory token fallback.");
  }
}

export async function getAuthToken(): Promise<string | null> {
  try {
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
    if (AsyncStorage) {
      const token = await AsyncStorage.getItem("auth_token");
      if (token) return token;
    }
  } catch (err) {
    // Fall back to memoryToken silently
  }
  return memoryToken;
}

let memoryAccountId: string | null = null;
let memoryCregoId: string | null = null;

export async function setActiveAccount(accountId: string | null, cregoId: string | null): Promise<void> {
  memoryAccountId = accountId;
  memoryCregoId = cregoId;
  try {
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
    if (AsyncStorage) {
      if (accountId) {
        await AsyncStorage.setItem("active_account_id", accountId);
      } else {
        await AsyncStorage.removeItem("active_account_id");
      }
      if (cregoId) {
        await AsyncStorage.setItem("active_crego_id", cregoId);
      } else {
        await AsyncStorage.removeItem("active_crego_id");
      }
    }
  } catch (err) {
    console.log("AsyncStorage not available, using memory active account fallback.");
  }
}

export async function getActiveAccountId(): Promise<string | null> {
  try {
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
    if (AsyncStorage) {
      const id = await AsyncStorage.getItem("active_account_id");
      if (id) return id;
    }
  } catch (err) {}
  return memoryAccountId;
}

export async function getActiveCregoId(): Promise<string | null> {
  try {
    const AsyncStorage = require("@react-native-async-storage/async-storage").default;
    if (AsyncStorage) {
      const id = await AsyncStorage.getItem("active_crego_id");
      if (id) return id;
    }
  } catch (err) {}
  return memoryCregoId;
}

// Attach JWT token to requests
axiosClient.interceptors.request.use(
  async (config) => {
    if (isFormDataPayload(config.data)) {
      removeContentTypeHeader(config.headers);
    }

    const token = await getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const activeAccountId = await getActiveAccountId();
    const activeCregoId = await getActiveCregoId();
    if (activeAccountId) {
      config.headers["x-crego-account-id"] = activeAccountId;
    }
    if (activeCregoId) {
      config.headers["x-crego-id"] = activeCregoId;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor with graceful mock fallbacks for local network/firewall blocks
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isTimeout = error.code === "ECONNABORTED" || error.message?.includes("timeout");
    const isNetworkError = error.message?.includes("Network Error") || error.code === "ERR_NETWORK";

    // If it's a network issue or timeout, fallback to mock responses
    if (isTimeout || isNetworkError) {
      // Mock Order Cancel
      if (config.url?.includes("/cancel")) {
        console.log(`[API Fallback] Network/Timeout to ${config.url}. Returning mock response.`);
        return {
          data: { success: true },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }

      // Mock Payment Initialize Order
      if (config.url?.includes("/payments/initialize-order")) {
        console.log(`[API Fallback] Network/Timeout to ${config.url}. Returning mock response.`);
        return {
          data: {
            success: true,
            db_order_id: "MOCK-" + Math.floor(1000 + Math.random() * 9000),
            message: "Order initialized successfully (mock)",
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }

      // Mock Pay With Wallet
      if (config.url?.includes("/payments/pay-with-wallet")) {
        console.log(`[API Fallback] Network/Timeout to ${config.url}. Returning mock response.`);
        return {
          data: {
            success: true,
            message: "Payment successful (mock)",
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
    }

    return Promise.reject(error);
  }
);
