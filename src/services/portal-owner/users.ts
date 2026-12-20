import { apiRequest, downloadFile } from "../api/client";
import { po, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerPlatformUserListItemDto,
  PortalOwnerPlatformUsersResponseDto,
  PortalOwnerToggleCompanyUserStatusRequestDto,
} from "./types.gen";

export interface PlatformUserFilters extends SearchParams {
  companyId?: string;
  status?: string;
}

/** Users across every company on the platform. */
export const users = {
  list: (params: PlatformUserFilters & PageParams = {}) =>
    apiRequest<PortalOwnerPlatformUsersResponseDto>(po`/users`, { params: { ...params } }),

  setStatus: (userId: string, body: PortalOwnerToggleCompanyUserStatusRequestDto) =>
    apiRequest<PortalOwnerPlatformUserListItemDto>(po`/users/${userId}/status`, { method: "PATCH", json: body }),

  resetPassword: (userId: string) =>
    apiRequest<string>(po`/users/${userId}/reset-password`, { method: "POST" }),

  export: (params: PlatformUserFilters = {}) =>
    downloadFile(po`/users/export`, "users.csv", { params: { ...params } }),
};
