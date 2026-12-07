import { getAccessToken, refreshSession } from "./authApi.js";

const apiBaseUrl = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, { method = "GET", body, retryUnauthorized = true } = {}) {
  const headers = {};
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    credentials: "include",
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (response.status === 401 && retryUnauthorized) {
    await refreshSession();
    return request(path, { method, body, retryUnauthorized: false });
  }

  if (!response.ok) {
    let message = "Não foi possível concluir a operação.";
    try {
      const data = await response.json();
      if (typeof data.error === "string") message = data.error;
    } catch {
      // Some HTTP errors have no JSON response body.
    }
    throw new ApiError(message, response.status);
  }

  return response.status === 204 ? null : response.json();
}

export function apiGet(path) {
  return request(path);
}

export function apiPost(path, body) {
  return request(path, { method: "POST", body });
}

export function apiPatch(path, body) {
  return request(path, { method: "PATCH", body });
}

export function apiDelete(path) {
  return request(path, { method: "DELETE" });
}

export async function apiListAll(path, collection) {
  const limit = 100;
  let offset = 0;
  let total = 0;
  const records = [];

  do {
    const url = new URL(path, "http://lootforge.local");
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));
    const result = await apiGet(`${url.pathname}${url.search}`);
    if (!Array.isArray(result[collection]) || !Number.isInteger(result.total)) {
      throw new Error(`Resposta inválida ao carregar ${collection}.`);
    }
    records.push(...result[collection]);
    total = result.total;
    if (offset < total && result[collection].length === 0) {
      throw new Error(`A API não retornou todos os registros de ${collection}.`);
    }
    offset += result[collection].length;
  } while (offset < total);

  return records;
}
