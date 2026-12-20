// Portal Owner API — https://virtualwatch.runasp.net/swagger/index.html?urls.primaryName=Portal+Owner+API
// Regenerate types after backend changes: npm run gen:api:portal-owner

import { announcements } from "./announcements";
import { auditLogs } from "./auditLogs";
import { companies } from "./companies";
import { companyWorkspace } from "./companyWorkspace";
import { finance } from "./finance";
import { referrals } from "./referrals";
import { subscriptions } from "./subscriptions";
import { users } from "./users";

export const portalOwnerService = {
  announcements,
  auditLogs,
  companies,
  companyWorkspace,
  finance,
  referrals,
  subscriptions,
  users,
};

export type * from "./types.gen";
export type { AnnouncementListParams } from "./announcements";
export type { AuditLogFilters } from "./auditLogs";
export type { CompanyListParams } from "./companies";
export type { CompanyUsersParams } from "./companyWorkspace";
export type { FinanceInvoiceFilters } from "./finance";
export type { ReferralFilters } from "./referrals";
export type { SubscriptionFilters } from "./subscriptions";
export type { PlatformUserFilters } from "./users";
export type { PageParams } from "./shared";
