import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { portalOwnerService as po } from "@/services/portal-owner";
import type {
  CompanyListParams,
  CompanyUsersParams,
  PageParams,
  PortalOwnerChangePlanRequestDto,
  PortalOwnerCreateCompanyRequestDto,
  PortalOwnerSendInvoiceRequestDto,
  PortalOwnerSuspendCompanyRequestDto,
  PortalOwnerUpdateCompanyRequestDto,
  PortalOwnerUpdateCompanyStatusRequestDto,
} from "@/services/portal-owner";
import { poKeys } from "./queryKeys";

const K = poKeys.companies;

// ---------------------------------------------------------------- queries

export function useCompanies(params: CompanyListParams) {
  return useQuery({
    queryKey: K.list(params),
    queryFn: () => po.companies.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCompany(companyId: string | undefined) {
  return useQuery({
    queryKey: K.detail(companyId ?? ""),
    queryFn: () => po.companies.get(companyId!),
    enabled: !!companyId,
  });
}

export function useCompanyOverview(companyId: string) {
  return useQuery({
    queryKey: K.workspace(companyId, "overview"),
    queryFn: () => po.companyWorkspace.overview(companyId),
  });
}

export function useCompanyUsers(companyId: string, params: CompanyUsersParams) {
  return useQuery({
    queryKey: K.workspace(companyId, "users", params),
    queryFn: () => po.companyWorkspace.users(companyId, params),
    placeholderData: keepPreviousData,
  });
}

/** Company-wide activity, or one user's activity when userId is given. */
export function useCompanyActivity(
  companyId: string,
  params: PageParams & { search?: string },
  userId?: string,
) {
  return useQuery({
    queryKey: K.workspace(companyId, userId ? `activity:${userId}` : "activity", params),
    queryFn: () =>
      userId
        ? po.companyWorkspace.userActivity(companyId, userId, { page: params.page, pageSize: params.pageSize })
        : po.companyWorkspace.activity(companyId, params),
    placeholderData: keepPreviousData,
  });
}

export function useCompanyBilling(companyId: string) {
  return useQuery({
    queryKey: K.workspace(companyId, "billing"),
    queryFn: () => po.companyWorkspace.billing(companyId),
  });
}

export function useCompanyInvoices(companyId: string, params: PageParams & { search?: string }) {
  return useQuery({
    queryKey: K.workspace(companyId, "invoices", params),
    queryFn: () => po.companyWorkspace.invoices(companyId, params),
    placeholderData: keepPreviousData,
  });
}

/**
 * One invoice for the invoice modal. With an invoiceId it reads the billing-history
 * invoice; without one, the company's latest invoice.
 */
export function useCompanyInvoice(companyId: string | undefined, invoiceId?: string | null, enabled = true) {
  return useQuery({
    queryKey: K.workspace(companyId ?? "", "invoice", { invoiceId: invoiceId ?? "latest" }),
    queryFn: () =>
      invoiceId
        ? po.companyWorkspace.invoice(companyId!, invoiceId)
        : po.companies.getInvoice(companyId!),
    enabled: enabled && !!companyId,
  });
}

export function useCompanySettings(companyId: string) {
  return useQuery({
    queryKey: K.workspace(companyId, "settings"),
    queryFn: () => po.companyWorkspace.settings(companyId),
  });
}

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: poKeys.subscriptions.plans(),
    queryFn: () => po.subscriptions.plans(),
    staleTime: 5 * 60_000,
  });
}

// -------------------------------------------------------------- mutations
// Every company mutation refetches all company data: lists, counts, details, tabs.

function useInvalidateCompanies() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: K.all });
}

export function useCreateCompany() {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: (body: PortalOwnerCreateCompanyRequestDto) => po.companies.create(body),
    onSuccess: invalidate,
  });
}

export function useUpdateCompany() {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: ({ companyId, body }: { companyId: string; body: PortalOwnerUpdateCompanyRequestDto }) =>
      po.companies.update(companyId, body),
    onSuccess: invalidate,
  });
}

export function useUpdateCompanyStatus() {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: ({ companyId, body }: { companyId: string; body: PortalOwnerUpdateCompanyStatusRequestDto }) =>
      po.companies.updateStatus(companyId, body),
    onSuccess: invalidate,
  });
}

export function useSuspendCompany() {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: ({ companyId, body }: { companyId: string; body: PortalOwnerSuspendCompanyRequestDto }) =>
      po.companyWorkspace.suspend(companyId, body),
    onSuccess: invalidate,
  });
}

export function useReactivateCompany() {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: (companyId: string) => po.companyWorkspace.reactivate(companyId),
    onSuccess: invalidate,
  });
}

export function useResetCompanyAdminPassword() {
  return useMutation({
    mutationFn: (companyId: string) => po.companies.resetPassword(companyId),
  });
}

export function useSendCompanyInvoice() {
  return useMutation({
    mutationFn: ({ companyId, body }: { companyId: string; body: PortalOwnerSendInvoiceRequestDto }) =>
      po.companies.sendInvoice(companyId, body),
  });
}

export function useImportCompanies() {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: (file: File) => po.companies.import(file),
    onSuccess: invalidate,
  });
}

export function useChangeCompanyPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ companyId, body }: { companyId: string; body: PortalOwnerChangePlanRequestDto }) =>
      po.companyWorkspace.changePlan(companyId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: K.all });
      qc.invalidateQueries({ queryKey: poKeys.subscriptions.all });
    },
  });
}

export function useRenewCompanySubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (companyId: string) => po.companyWorkspace.renew(companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: K.all });
      qc.invalidateQueries({ queryKey: poKeys.subscriptions.all });
    },
  });
}

export function useSetCompanyUserStatus(companyId: string) {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: ({ userId, isActive, reason }: { userId: string; isActive: boolean; reason?: string }) =>
      po.companyWorkspace.setUserStatus(companyId, userId, { isActive, reason }),
    onSuccess: invalidate,
  });
}

export function useResetCompanyUserPassword(companyId: string) {
  return useMutation({
    mutationFn: (userId: string) => po.companyWorkspace.resetUserPassword(companyId, userId),
  });
}
