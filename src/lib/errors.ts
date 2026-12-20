import { ApiError } from "@/services/api/client";

/** A user-facing message for a failed request. */
export function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}
