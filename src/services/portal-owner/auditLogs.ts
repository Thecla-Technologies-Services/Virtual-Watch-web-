import { apiRequest, downloadFile } from "../api/client";
import { po, type DateRangeParams, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerAuditLogItemDto,
  PortalOwnerAuditLogItemDtoPaginatedResponseDto,
  PortalOwnerAuditLogLookupsDto,
} from "./types.gen";

export interface AuditLogFilters extends SearchParams, DateRangeParams {
  action?: string;
  entityType?: string;
  companyId?: string;
}

export const auditLogs = {
  list: (params: AuditLogFilters & PageParams = {}) =>
    apiRequest<PortalOwnerAuditLogItemDtoPaginatedResponseDto>(po`/audit-logs`, { params: { ...params } }),

  get: (auditLogId: string) =>
    apiRequest<PortalOwnerAuditLogItemDto>(po`/audit-logs/${auditLogId}`),

  lookups: () => apiRequest<PortalOwnerAuditLogLookupsDto>(po`/audit-logs/lookups`),

  export: (params: AuditLogFilters = {}) =>
    downloadFile(po`/audit-logs/export`, "audit-logs.csv", { params: { ...params } }),
};
