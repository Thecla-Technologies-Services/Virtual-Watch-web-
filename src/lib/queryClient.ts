import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/services/api/client";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Don't retry client errors (bad request, not found, forbidden); retry network/5xx once.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.statusCode && error.statusCode < 500) return false;
        return failureCount < 1;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
