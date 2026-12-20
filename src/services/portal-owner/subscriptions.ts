import { apiRequest, downloadFile } from "../api/client";
import { po, type PageParams, type SearchParams } from "./shared";
import type {
  PortalOwnerCancelSubscriptionPreviewDto,
  PortalOwnerCancelSubscriptionRequestDto,
  PortalOwnerChangePlanRequestDto,
  PortalOwnerExtendSubscriptionPreviewDto,
  PortalOwnerExtendSubscriptionRequestDto,
  PortalOwnerSubscriptionListItemDto,
  PortalOwnerSubscriptionLookupsDto,
  PortalOwnerSubscriptionPlanCardDto,
  PortalOwnerSubscriptionsDashboardDto,
  PortalOwnerUpdatePlanRequestDto,
} from "./types.gen";

export interface SubscriptionFilters extends SearchParams {
  status?: string;
}

export const subscriptions = {
  dashboard: (params: SubscriptionFilters & PageParams = {}) =>
    apiRequest<PortalOwnerSubscriptionsDashboardDto>(po`/subscriptions`, { params: { ...params } }),

  lookups: () => apiRequest<PortalOwnerSubscriptionLookupsDto>(po`/subscriptions/lookups`),

  plans: () => apiRequest<PortalOwnerSubscriptionPlanCardDto[]>(po`/subscriptions/plans`),

  updatePlan: (planId: string, body: PortalOwnerUpdatePlanRequestDto) =>
    apiRequest<PortalOwnerSubscriptionPlanCardDto>(po`/subscriptions/plans/${planId}`, { method: "PUT", json: body }),

  changePlan: (companyId: string, body: PortalOwnerChangePlanRequestDto) =>
    apiRequest<PortalOwnerSubscriptionListItemDto>(po`/subscriptions/${companyId}/change-plan`, {
      method: "POST",
      json: body,
    }),

  extendPreview: (companyId: string, days: number) =>
    apiRequest<PortalOwnerExtendSubscriptionPreviewDto>(po`/subscriptions/${companyId}/extend-preview`, {
      params: { days },
    }),

  extend: (companyId: string, body: PortalOwnerExtendSubscriptionRequestDto) =>
    apiRequest<PortalOwnerSubscriptionListItemDto>(po`/subscriptions/${companyId}/extend`, { method: "POST", json: body }),

  cancelPreview: (companyId: string) =>
    apiRequest<PortalOwnerCancelSubscriptionPreviewDto>(po`/subscriptions/${companyId}/cancel-preview`),

  cancel: (companyId: string, body: PortalOwnerCancelSubscriptionRequestDto) =>
    apiRequest<PortalOwnerSubscriptionListItemDto>(po`/subscriptions/${companyId}/cancel`, { method: "POST", json: body }),

  export: (params: SubscriptionFilters = {}) =>
    downloadFile(po`/subscriptions/export`, "subscriptions.csv", { params: { ...params } }),
};
