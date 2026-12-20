// Where auth tokens live, and how they are read out of API responses.

const TOKEN_KEY = "token";
const REFRESH_TOKEN_KEY = "refresh_token";
export const AUTH_USER_KEY = "auth_user";

/** Fired on window when the API rejects our session and we could not refresh it. */
export const UNAUTHORIZED_EVENT = "auth:unauthorized";

export interface SessionTokens {
  accessToken: string;
  refreshToken?: string | null;
}

export const session = {
  getAccessToken: () => localStorage.getItem(TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),

  setTokens({ accessToken, refreshToken }: SessionTokens) {
    localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },

  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  },
};

/**
 * The login and refresh-token endpoints are typed as a bare ApiResponse in the
 * spec, so the token's location isn't documented. Accept the common shapes:
 *   data: "<jwt>"
 *   data: { accessToken | token | jwtToken, refreshToken }
 */
export function extractTokens(data: unknown): SessionTokens | null {
  if (typeof data === "string" && data.length > 0) return { accessToken: data };
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    const accessToken = d.accessToken ?? d.token ?? d.jwtToken ?? d.access_token;
    const refreshToken = d.refreshToken ?? d.refresh_token;
    if (typeof accessToken === "string" && accessToken.length > 0) {
      return {
        accessToken,
        refreshToken: typeof refreshToken === "string" ? refreshToken : null,
      };
    }
  }
  return null;
}
