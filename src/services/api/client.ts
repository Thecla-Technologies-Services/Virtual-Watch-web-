import { extractTokens, session, UNAUTHORIZED_EVENT } from "./session";

export const API_BASE_URL = "https://virtualwatch.runasp.net";

export class ApiError extends Error {
  public statusCode?: number;
  public errorCode?: string | null;
  public data?: unknown;

  constructor(message: string, statusCode?: number, data?: unknown, errorCode?: string | null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
    this.errorCode = errorCode;
  }
}

/** The envelope every JSON endpoint on this backend responds with. */
export interface ApiEnvelope<T = unknown> {
  isSuccess?: boolean;
  errorCode?: string | null;
  message?: string | null;
  data?: T;
}

type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface FetchOptions extends Omit<RequestInit, "body"> {
  params?: QueryParams;
  /** Serialised as JSON with the right Content-Type. */
  json?: unknown;
  /** Raw body. FormData is sent without a Content-Type so the browser adds the boundary. */
  body?: BodyInit | null;
  /** Skip the refresh-and-retry on 401 (used by the auth endpoints themselves). */
  skipAuthRefresh?: boolean;
}

function buildUrl(endpoint: string, params?: QueryParams) {
  let url = `${API_BASE_URL}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") searchParams.append(k, String(v));
    }
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }
  return url;
}

function buildInit(options: FetchOptions): RequestInit {
  const { params: _params, json, body, headers, skipAuthRefresh: _skip, ...rest } = options;
  void _params;
  void _skip;

  const merged: Record<string, string> = {};
  const token = session.getAccessToken();
  if (token) merged.Authorization = `Bearer ${token}`;

  let finalBody: BodyInit | null | undefined = body;
  if (json !== undefined) {
    finalBody = JSON.stringify(json);
    merged["Content-Type"] = "application/json";
  } else if (typeof body === "string") {
    // Legacy callers pass JSON.stringify(...) as body.
    merged["Content-Type"] = "application/json";
  }

  // Caller headers win; an empty value means "don't send this header".
  for (const [k, v] of Object.entries((headers ?? {}) as Record<string, string>)) {
    if (v === "") delete merged[k];
    else merged[k] = v;
  }
  if (finalBody instanceof FormData) delete merged["Content-Type"];

  return { ...rest, headers: merged, body: finalBody };
}

// ---- 401 handling: refresh once (shared across concurrent requests), else sign out.

let refreshInFlight: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const accessToken = session.getAccessToken();
  const refreshToken = session.getRefreshToken();
  if (!accessToken || !refreshToken) return false;

  refreshInFlight ??= (async () => {
    try {
      const res = await fetch(buildUrl("/api/auth/refresh-token"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken, refreshToken }),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as ApiEnvelope;
      const tokens = body.isSuccess === false ? null : extractTokens(body.data);
      if (!tokens) return false;
      session.setTokens(tokens);
      return true;
    } catch {
      return false;
    } finally {
      queueMicrotask(() => (refreshInFlight = null));
    }
  })();
  return refreshInFlight;
}

function signOut() {
  session.clear();
  window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
}

async function send(endpoint: string, options: FetchOptions): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(buildUrl(endpoint, options.params), buildInit(options));
  } catch (error) {
    throw new ApiError(error instanceof Error ? error.message : "Network error");
  }

  if (response.status === 401 && !options.skipAuthRefresh && session.getAccessToken()) {
    if (await tryRefresh()) {
      return send(endpoint, { ...options, skipAuthRefresh: true });
    }
    signOut();
  }
  return response;
}

async function readBody(response: Response): Promise<unknown> {
  const isJson = response.headers.get("content-type")?.includes("json");
  return isJson ? response.json() : response.text();
}

function errorFrom(response: Response, data: unknown): ApiError {
  const env = (data && typeof data === "object" ? data : {}) as ApiEnvelope & { title?: string };
  const message = env.message || env.title || response.statusText || "Request failed";
  return new ApiError(message, response.status, data, env.errorCode);
}

/**
 * Low-level call: returns the parsed response body as-is (the full envelope).
 * Throws ApiError on a non-2xx status. Kept for the existing auth/user services.
 */
export async function apiClient<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const response = await send(endpoint, options);
  const data = await readBody(response);
  if (!response.ok) throw errorFrom(response, data);
  return data as T;
}

/**
 * Preferred call for new services: unwraps the envelope and returns `data`.
 * Throws ApiError on a non-2xx status *or* on `isSuccess: false`.
 *
 *   const company = await apiRequest<PortalOwnerCompanyDetailsDto>(`/api/portal-owner/companies/${id}`);
 */
export async function apiRequest<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const response = await send(endpoint, options);
  const body = await readBody(response);
  if (!response.ok) throw errorFrom(response, body);

  if (body && typeof body === "object" && "isSuccess" in body) {
    const env = body as ApiEnvelope<T>;
    if (env.isSuccess === false) {
      throw new ApiError(env.message || "Request failed", response.status, body, env.errorCode);
    }
    return env.data as T;
  }
  return body as T;
}

/** Fetches a binary or text response (CSV export, PDF) as a Blob plus its filename. */
export async function apiBlob(
  endpoint: string,
  options: FetchOptions = {},
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await send(endpoint, options);
  if (!response.ok) throw errorFrom(response, await readBody(response));
  return { blob: await response.blob(), filename: filenameFrom(response) };
}

/** Fetches a file and saves it through the browser's download flow. */
export async function downloadFile(
  endpoint: string,
  fallbackName: string,
  options: FetchOptions = {},
): Promise<void> {
  const { blob, filename } = await apiBlob(endpoint, options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function filenameFrom(response: Response): string | null {
  const cd = response.headers.get("content-disposition");
  if (!cd) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(cd);
  if (star) return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(cd);
  return plain ? plain[1].trim() : null;
}
