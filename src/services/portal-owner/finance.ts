import { apiBlob, apiRequest, downloadFile } from "../api/client";
import { po, type DateRangeParams, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerCompanyInvoiceDto,
  PortalOwnerFinanceInvoicesResponseDto,
  PortalOwnerFinanceLookupsDto,
  PortalOwnerFinanceSummaryDto,
  PortalOwnerProcessRefundRequestDto,
  PortalOwnerRefundPreviewDto,
  PortalOwnerRefundResponseDto,
  PortalOwnerReissueInvoiceRequestDto,
  PortalOwnerSendInvoiceReminderRequestDto,
} from "./types.gen";

export interface FinanceInvoiceFilters extends SearchParams, DateRangeParams {
  status?: string;
  companyId?: string;
}

export const finance = {
  summary: () => apiRequest<PortalOwnerFinanceSummaryDto>(po`/finance/summary`),

  lookups: () => apiRequest<PortalOwnerFinanceLookupsDto>(po`/finance/lookups`),

  invoices: (params: FinanceInvoiceFilters & PageParams = {}) =>
    apiRequest<PortalOwnerFinanceInvoicesResponseDto>(po`/finance/invoices`, { params: { ...params } }),

  invoice: (invoiceId: string) =>
    apiRequest<PortalOwnerCompanyInvoiceDto>(po`/finance/invoices/${invoiceId}`),

  /** The PDF as a Blob, for previewing in the browser. */
  invoicePdf: (invoiceId: string) => apiBlob(po`/finance/invoices/${invoiceId}/pdf`),

  downloadInvoicePdf: (invoiceId: string) =>
    downloadFile(po`/finance/invoices/${invoiceId}/pdf`, `invoice-${invoiceId}.pdf`),

  refundPreview: (invoiceId: string) =>
    apiRequest<PortalOwnerRefundPreviewDto>(po`/finance/invoices/${invoiceId}/refund-preview`),

  refund: (invoiceId: string, body: PortalOwnerProcessRefundRequestDto) =>
    apiRequest<PortalOwnerRefundResponseDto>(po`/finance/invoices/${invoiceId}/refund`, { method: "POST", json: body }),

  reissue: (invoiceId: string, body: PortalOwnerReissueInvoiceRequestDto) =>
    apiRequest<boolean>(po`/finance/invoices/${invoiceId}/reissue`, { method: "POST", json: body }),

  sendReminder: (invoiceId: string, body: PortalOwnerSendInvoiceReminderRequestDto) =>
    apiRequest<boolean>(po`/finance/invoices/${invoiceId}/reminder`, { method: "POST", json: body }),

  exportInvoices: (params: FinanceInvoiceFilters = {}) =>
    downloadFile(po`/finance/invoices/export`, "invoices.csv", { params: { ...params } }),

  downloadReport: (params: FinanceInvoiceFilters = {}) =>
    downloadFile(po`/finance/report`, "finance-report", { params: { ...params } }),
};
