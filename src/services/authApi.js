const apiBaseUrl = import.meta.env.VITE_API_URL ?? "";
let accessToken = null;
let refreshRequest = null;

export class AuthApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
  }
}

async function request(path, body) {
  const headers = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify(body ?? {}),
  });

  if (!response.ok) {
    let message = "Não foi possível concluir a autenticação.";
    try {
      const data = await response.json();
      if (typeof data.error === "string") message = data.error;
    } catch {
      // The response body may be empty or not JSON; retain the explicit fallback message.
    }
    throw new AuthApiError(message, response.status);
  }

  if (response.status === 204) return null;
  return response.json();
}

function acceptSession(session) {
  accessToken = session.accessToken;
  return session;
}

export async function login(email, password) {
  return acceptSession(await request("/api/auth/login", { email, password }));
}

export async function register(displayName, email, password) {
  return acceptSession(await request("/api/auth/register", { displayName, email, password }));
}

export function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = request("/api/auth/refresh")
      .then(acceptSession)
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}

export async function logout() {
  try {
    await request("/api/auth/logout");
  } finally {
    accessToken = null;
  }
}

export function getAccessToken() {
  return accessToken;
}

export function clearAccessToken() {
  accessToken = null;
}
