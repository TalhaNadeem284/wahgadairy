// Talks to the Wahga Dairy online server (server/index.js, /client/* routes).
import AsyncStorage from "@react-native-async-storage/async-storage";

// EXPO_PUBLIC_API_URL overrides it for testing against a local server.
export const API_URL = process.env.EXPO_PUBLIC_API_URL || "https://wahga-dairy-api.onrender.com";

// The free server sleeps when nobody uses it; the first call can take ~1 minute.
const TIMEOUT_MS = 100000;
const SAVED_KEY = "wahga.client.login";

export class LoggedOut extends Error {}

async function request(path, { method = "GET", body, token } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (err) {
    throw new Error(
      err && err.name === "AbortError"
        ? "The dairy server did not answer. Check your internet and try again."
        : "No internet. Please connect and try again."
    );
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401) throw new LoggedOut("Please enter your house number again.");
  if (res.status === 429) throw new Error("Too many tries — wait 5 minutes.");
  let out;
  try { out = await res.json(); } catch { throw new Error(`Server error (${res.status}). Try again.`); }
  if (!out || out.ok !== true) throw new Error((out && out.error) || `Server error (${res.status}).`);
  return out;
}

export const api = {
  societies: () => request("/client/societies").then((r) => r.societies),
  /** → { token } or { choices: [{ id, name }] } when several accounts share the house */
  login: (house_no, society, client_id) => request("/client/login", { method: "POST", body: { house_no, society, client_id } }),
  summary: (token) => request("/client/summary", { token }).then((r) => r.data),
  month: (token, ym) => request("/client/month?m=" + encodeURIComponent(ym), { token }).then((r) => r.data),
  payments: (token) => request("/client/payments", { token }).then((r) => r.data),
  challenges: (token) => request("/client/challenges", { token }).then((r) => r.data),
  challenge: (token, body) => request("/client/challenges", { method: "POST", token, body }).then((r) => r.data),
  // dairy owner: farm password → home (GHAR) milk by month
  ownerLogin: (password) => request("/client/owner-login", { method: "POST", body: { password } }),
  homeMonth: (token, ym) => request("/client/home?m=" + encodeURIComponent(ym), { token }).then((r) => r.data),
};

/* The login is kept on the phone until the client taps "Forgot / not me". */
export async function loadLogin() {
  try {
    const raw = await AsyncStorage.getItem(SAVED_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export async function saveLogin(login) {
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(login));
}
export async function clearLogin() {
  try { await AsyncStorage.removeItem(SAVED_KEY); } catch { /* nothing saved */ }
}
