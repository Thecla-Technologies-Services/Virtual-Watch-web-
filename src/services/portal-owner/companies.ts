import { apiRequest, downloadFile } from "../api/client";
import { fileForm, po, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerCompanyCreatedResponseDto,
  PortalOwnerCompanyDetailsDto,
  PortalOwnerCompanyImportResultDto,
  PortalOwnerCompanyInvoiceDto,
  PortalOwnerCompanyListResponseDto,
  PortalOwnerCreateCompanyRequestDto,
  PortalOwnerSendInvoiceRequestDto,
  PortalOwnerUpdateCompanyRequestDto,
  PortalOwnerUpdateCompanyStatusRequestDto,
} from "./types.gen";

export interface CompanyListParams extends PageParams, SearchParams {
  status?: string;
}

export const companies = {
  list: (params: CompanyListParams = {}) =>
    apiRequest<PortalOwnerCompanyListResponseDto>(po`/companies`, { params: { ...params } }),

  get: (companyId: string) =>
    apiRequest<PortalOwnerCompanyDetailsDto>(po`/companies/${companyId}`),

  create: (body: PortalOwnerCreateCompanyRequestDto) =>
    apiRequest<PortalOwnerCompanyCreatedResponseDto>(po`/companies`, { method: "POST", json: body }),

  update: (companyId: string, body: PortalOwnerUpdateCompanyRequestDto) =>
    apiRequest<PortalOwnerCompanyDetailsDto>(po`/companies/${companyId}`, { method: "PUT", json: body }),

  updateStatus: (companyId: string, body: PortalOwnerUpdateCompanyStatusRequestDto) =>
    apiRequest<PortalOwnerCompanyDetailsDto>(po`/companies/${companyId}/status`, { method: "PATCH", json: body }),

  /** Resets the company admin's password. Returns a message or temporary password from the server. */
  resetPassword: (companyId: string) =>
    apiRequest<string>(po`/companies/${companyId}/reset-password`, { method: "POST" }),

  /** Latest invoice, or a specific one when invoiceId is given. */
  getInvoice: (companyId: string, invoiceId?: string) =>
    apiRequest<PortalOwnerCompanyInvoiceDto>(po`/companies/${companyId}/invoice`, { params: { invoiceId } }),

  sendInvoice: (companyId: string, body: PortalOwnerSendInvoiceRequestDto) =>
    apiRequest<boolean>(po`/companies/${companyId}/send-invoice`, { method: "POST", json: body }),

  export: (params: Omit<CompanyListParams, keyof PageParams> = {}) =>
    downloadFile(po`/companies/export`, "companies.csv", { params: { ...params } }),

  downloadImportSample: () =>
    downloadFile(po`/companies/import/sample-csv`, "companies-import-sample.csv"),

  import: (file: File) =>
    apiRequest<PortalOwnerCompanyImportResultDto>(po`/companies/import`, { method: "POST", body: fileForm(file) }),
};
