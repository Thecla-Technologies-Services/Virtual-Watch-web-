import { apiBlob, apiRequest, downloadFile } from "../api/client";
import { po, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerBillingHistoryItemDtoPaginatedResponseDto,
  PortalOwnerChangePlanRequestDto,
  PortalOwnerCompanyActivityLogDtoPaginatedResponseDto,
  PortalOwnerCompanyBillingDto,
  PortalOwnerCompanyDetailsDto,
  PortalOwnerCompanyEmailLogDtoPortalOwnerPlaceholderSectionDto,
  PortalOwnerCompanyInvoiceDto,
  PortalOwnerCompanyOverviewDto,
  PortalOwnerCompanySettingsDto,
  PortalOwnerCompanySupportTicketDtoPortalOwnerPlaceholderSectionDto,
  PortalOwnerCompanyUserListItemDto,
  PortalOwnerCompanyUserListItemDtoPaginatedResponseDto,
  PortalOwnerSuspendCompanyRequestDto,
  PortalOwnerToggleCompanyUserStatusRequestDto,
} from "./types.gen";

export interface CompanyUsersParams extends PageParams, SearchParams {
  status?: string;
}

/** Everything on the company details page (/portal-owner/companies/:id). */
export const companyWorkspace = {
  overview: (companyId: string) =>
    apiRequest<PortalOwnerCompanyOverviewDto>(po`/companies/${companyId}/overview`),

  changePlan: (companyId: string, body: PortalOwnerChangePlanRequestDto) =>
    apiRequest<PortalOwnerCompanyBillingDto>(po`/companies/${companyId}/change-plan`, { method: "POST", json: body }),

  suspend: (companyId: string, body: PortalOwnerSuspendCompanyRequestDto) =>
    apiRequest<PortalOwnerCompanyDetailsDto>(po`/companies/${companyId}/suspend`, { method: "POST", json: body }),

  reactivate: (companyId: string) =>
    apiRequest<PortalOwnerCompanyDetailsDto>(po`/companies/${companyId}/reactivate`, { method: "POST" }),

  // ---- Users tab
  users: (companyId: string, params: CompanyUsersParams = {}) =>
    apiRequest<PortalOwnerCompanyUserListItemDtoPaginatedResponseDto>(po`/companies/${companyId}/users`, {
      params: { ...params },
    }),

  userActivity: (companyId: string, userId: string, params: PageParams = {}) =>
    apiRequest<PortalOwnerCompanyActivityLogDtoPaginatedResponseDto>(
      po`/companies/${companyId}/users/${userId}/activity`,
      { params: { ...params } },
    ),

  setUserStatus: (companyId: string, userId: string, body: PortalOwnerToggleCompanyUserStatusRequestDto) =>
    apiRequest<PortalOwnerCompanyUserListItemDto>(po`/companies/${companyId}/users/${userId}/status`, {
      method: "PATCH",
      json: body,
    }),

  resetUserPassword: (companyId: string, userId: string) =>
    apiRequest<string>(po`/companies/${companyId}/users/${userId}/reset-password`, { method: "POST" }),

  // ---- Billing tab
  billing: (companyId: string) =>
    apiRequest<PortalOwnerCompanyBillingDto>(po`/companies/${companyId}/billing`),

  renew: (companyId: string) =>
    apiRequest<PortalOwnerCompanyBillingDto>(po`/companies/${companyId}/billing/renew`, { method: "POST" }),

  invoices: (companyId: string, params: PageParams & SearchParams = {}) =>
    apiRequest<PortalOwnerBillingHistoryItemDtoPaginatedResponseDto>(po`/companies/${companyId}/billing/invoices`, {
      params: { ...params },
    }),

  invoice: (companyId: string, invoiceId: string) =>
    apiRequest<PortalOwnerCompanyInvoiceDto>(po`/companies/${companyId}/billing/invoices/${invoiceId}`),

  /** The PDF as a Blob, for previewing in the browser. */
  invoicePdf: (companyId: string, invoiceId: string) =>
    apiBlob(po`/companies/${companyId}/billing/invoices/${invoiceId}/pdf`),

  downloadInvoicePdf: (companyId: string, invoiceId: string) =>
    downloadFile(po`/companies/${companyId}/billing/invoices/${invoiceId}/pdf`, `invoice-${invoiceId}.pdf`),

  exportInvoices: (companyId: string) =>
    downloadFile(po`/companies/${companyId}/billing/invoices/export`, `company-${companyId}-invoices.csv`),

  // ---- Activity, Support, Emails, Settings tabs
  activity: (companyId: string, params: PageParams & SearchParams = {}) =>
    apiRequest<PortalOwnerCompanyActivityLogDtoPaginatedResponseDto>(po`/companies/${companyId}/activity`, {
      params: { ...params },
    }),

  /** Backend returns a placeholder section for now. */
  supportTickets: (companyId: string) =>
    apiRequest<PortalOwnerCompanySupportTicketDtoPortalOwnerPlaceholderSectionDto>(
      po`/companies/${companyId}/support-tickets`,
    ),

  /** Backend returns a placeholder section for now. */
  emails: (companyId: string) =>
    apiRequest<PortalOwnerCompanyEmailLogDtoPortalOwnerPlaceholderSectionDto>(po`/companies/${companyId}/emails`),

  settings: (companyId: string) =>
    apiRequest<PortalOwnerCompanySettingsDto>(po`/companies/${companyId}/settings`),
};
