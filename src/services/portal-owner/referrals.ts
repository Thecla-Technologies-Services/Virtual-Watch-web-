import { apiRequest, downloadFile } from "../api/client";
import { po, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerCreateReferralRequestDto,
  PortalOwnerIssueReferralRewardRequestDto,
  PortalOwnerReferralListItemDto,
  PortalOwnerReferralLookupsDto,
  PortalOwnerReferralsDashboardDto,
  PortalOwnerUpdateReferralStatusRequestDto,
} from "./types.gen";

export interface ReferralFilters extends SearchParams {
  status?: string;
}

export const referrals = {
  dashboard: (params: ReferralFilters & PageParams = {}) =>
    apiRequest<PortalOwnerReferralsDashboardDto>(po`/referrals`, { params: { ...params } }),

  lookups: () => apiRequest<PortalOwnerReferralLookupsDto>(po`/referrals/lookups`),

  get: (referralId: string) =>
    apiRequest<PortalOwnerReferralListItemDto>(po`/referrals/${referralId}`),

  create: (body: PortalOwnerCreateReferralRequestDto) =>
    apiRequest<PortalOwnerReferralListItemDto>(po`/referrals`, { method: "POST", json: body }),

  issueReward: (referralId: string, body: PortalOwnerIssueReferralRewardRequestDto) =>
    apiRequest<PortalOwnerReferralListItemDto>(po`/referrals/${referralId}/issue-reward`, { method: "POST", json: body }),

  updateStatus: (referralId: string, body: PortalOwnerUpdateReferralStatusRequestDto) =>
    apiRequest<PortalOwnerReferralListItemDto>(po`/referrals/${referralId}/status`, { method: "PATCH", json: body }),

  export: (params: ReferralFilters = {}) =>
    downloadFile(po`/referrals/export`, "referrals.csv", { params: { ...params } }),
};
