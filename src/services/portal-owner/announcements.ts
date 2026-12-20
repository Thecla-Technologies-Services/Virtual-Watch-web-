import { apiRequest } from "../api/client";
import { fileForm, po, type PageParams, type SearchParams } from "./shared";
import type {
  AnnouncementType,
  PortalOwnerAnnouncementAttachmentDto,
  PortalOwnerAnnouncementDetailDto,
  PortalOwnerAnnouncementListItemDtoPaginatedResponseDto,
  PortalOwnerAnnouncementLookupsDto,
  PortalOwnerAnnouncementPreviewDto,
  PortalOwnerCreateAnnouncementRequestDto,
  PortalOwnerPreviewAnnouncementRequestDto,
  PortalOwnerToggleAnnouncementBannerRequestDto,
} from "./types.gen";

export interface AnnouncementListParams extends PageParams, SearchParams {
  type?: AnnouncementType;
  status?: string;
}

export const announcements = {
  list: (params: AnnouncementListParams = {}) =>
    apiRequest<PortalOwnerAnnouncementListItemDtoPaginatedResponseDto>(po`/announcements`, { params: { ...params } }),

  lookups: () => apiRequest<PortalOwnerAnnouncementLookupsDto>(po`/announcements/lookups`),

  get: (announcementId: string) =>
    apiRequest<PortalOwnerAnnouncementDetailDto>(po`/announcements/${announcementId}`),

  create: (body: PortalOwnerCreateAnnouncementRequestDto) =>
    apiRequest<PortalOwnerAnnouncementDetailDto>(po`/announcements`, { method: "POST", json: body }),

  remove: (announcementId: string) =>
    apiRequest<boolean>(po`/announcements/${announcementId}`, { method: "DELETE" }),

  preview: (body: PortalOwnerPreviewAnnouncementRequestDto) =>
    apiRequest<PortalOwnerAnnouncementPreviewDto>(po`/announcements/preview`, { method: "POST", json: body }),

  /** Upload first, then reference the returned attachment when creating the announcement. */
  uploadAttachment: (file: File) =>
    apiRequest<PortalOwnerAnnouncementAttachmentDto>(po`/announcements/attachments`, {
      method: "POST",
      body: fileForm(file),
    }),

  toggleBanner: (announcementId: string, body: PortalOwnerToggleAnnouncementBannerRequestDto) =>
    apiRequest<PortalOwnerAnnouncementDetailDto>(po`/announcements/${announcementId}/banner`, {
      method: "PATCH",
      json: body,
    }),
};
