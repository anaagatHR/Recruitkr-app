import axios from "axios";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * The app talks to the same backend as recruitkr.com (api.recruitkr.com). That
 * backend shares its database with RecruitKr OS, so a resume uploaded or a
 * message sent here is what the recruiters see.
 *
 * Base URL: app.json extra.apiOrigin, overridable with EXPO_PUBLIC_API_ORIGIN
 * for local testing. Routes live under /api/v1, except auth and uploads.
 */
export const API_ORIGIN = (
  process.env.EXPO_PUBLIC_API_ORIGIN ||
  Constants.expoConfig?.extra?.apiOrigin ||
  "https://api.recruitkr.com"
).replace(/\/$/, "");

const TOKENS_KEY = "rk.tokens";

let tokens = null; // { accessToken, refreshToken }
let tokensLoaded = false;
let onSessionExpired = null;

export async function loadTokens() {
  if (!tokensLoaded) {
    try {
      tokens = JSON.parse((await AsyncStorage.getItem(TOKENS_KEY)) || "null");
    } catch {
      tokens = null;
    }
    tokensLoaded = true;
  }
  return tokens;
}

export async function saveTokens(next) {
  tokens = next && next.accessToken ? { accessToken: next.accessToken, refreshToken: next.refreshToken } : null;
  tokensLoaded = true;
  if (tokens) await AsyncStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  else await AsyncStorage.removeItem(TOKENS_KEY);
}

export function getAccessToken() {
  return tokens?.accessToken || null;
}

export function setSessionExpiredHandler(fn) {
  onSessionExpired = fn;
}

const http = axios.create({ baseURL: API_ORIGIN, timeout: 30000 });

http.interceptors.request.use(async (config) => {
  await loadTokens();
  if (tokens?.accessToken) config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  return config;
});

// One refresh at a time; parallel 401s wait for the same promise.
let refreshing = null;
async function refreshTokens() {
  if (!tokens?.refreshToken) throw new Error("no refresh token");
  if (!refreshing) {
    refreshing = axios
      .post(`${API_ORIGIN}/api/auth/refresh`, { refreshToken: tokens.refreshToken }, { timeout: 20000 })
      .then((res) => saveTokens(res.data?.data))
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/** Turn any failure into an Error with a message a person can act on. */
export class ApiError extends Error {
  constructor(message, { status, code, data } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const isAuthCall = String(original.url || "").includes("/api/auth/");

    if (status === 401 && !original._retried && !isAuthCall && tokens?.refreshToken) {
      original._retried = true;
      try {
        await refreshTokens();
        original.headers = { ...(original.headers || {}), Authorization: `Bearer ${tokens.accessToken}` };
        return http(original);
      } catch {
        await saveTokens(null);
        onSessionExpired?.();
      }
    } else if (status === 401 && !isAuthCall) {
      await saveTokens(null);
      onSessionExpired?.();
    }

    if (!error.response) {
      return Promise.reject(
        new ApiError("No connection. Check your internet and try again.", { code: "NETWORK" })
      );
    }
    const body = error.response.data || {};
    // Validation errors carry per-field issues in `details`; the first one is
    // more useful than the generic "check the highlighted details".
    const firstIssue = Array.isArray(body.details) ? body.details[0]?.message : null;
    return Promise.reject(
      new ApiError(firstIssue || body.message || "Something went wrong. Please try again.", {
        status,
        code: body.code,
        data: body.data,
      })
    );
  }
);

export default http;
