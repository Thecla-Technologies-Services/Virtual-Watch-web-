// React Query keys for the portal owner. Invalidate a prefix to refetch everything
// beneath it, e.g. queryClient.invalidateQueries({ queryKey: poKeys.companies.all }).

export const poKeys = {
  all: ["portal-owner"] as const,

  companies: {
    all: ["portal-owner", "companies"] as const,
    list: (params: object) => ["portal-owner", "companies", "list", params] as const,
    detail: (id: string) => ["portal-owner", "companies", "detail", id] as const,
    workspace: (id: string, section: string, params?: object) =>
      ["portal-owner", "companies", "detail", id, section, params ?? {}] as const,
  },

  finance: {
    all: ["portal-owner", "finance"] as const,
    summary: () => ["portal-owner", "finance", "summary"] as const,
    invoices: (params: object) => ["portal-owner", "finance", "invoices", params] as const,
    invoice: (id: string) => ["portal-owner", "finance", "invoice", id] as const,
    lookups: () => ["portal-owner", "finance", "lookups"] as const,
  },

  subscriptions: {
    all: ["portal-owner", "subscriptions"] as const,
    dashboard: (params: object) => ["portal-owner", "subscriptions", "dashboard", params] as const,
    plans: () => ["portal-owner", "subscriptions", "plans"] as const,
    lookups: () => ["portal-owner", "subscriptions", "lookups"] as const,
  },

  referrals: {
    all: ["portal-owner", "referrals"] as const,
    dashboard: (params: object) => ["portal-owner", "referrals", "dashboard", params] as const,
    detail: (id: string) => ["portal-owner", "referrals", "detail", id] as const,
    lookups: () => ["portal-owner", "referrals", "lookups"] as const,
  },

  announcements: {
    all: ["portal-owner", "announcements"] as const,
    list: (params: object) => ["portal-owner", "announcements", "list", params] as const,
    detail: (id: string) => ["portal-owner", "announcements", "detail", id] as const,
    lookups: () => ["portal-owner", "announcements", "lookups"] as const,
  },

  auditLogs: {
    all: ["portal-owner", "audit-logs"] as const,
    list: (params: object) => ["portal-owner", "audit-logs", "list", params] as const,
    detail: (id: string) => ["portal-owner", "audit-logs", "detail", id] as const,
    lookups: () => ["portal-owner", "audit-logs", "lookups"] as const,
  },

  users: {
    all: ["portal-owner", "users"] as const,
    list: (params: object) => ["portal-owner", "users", "list", params] as const,
  },
};
