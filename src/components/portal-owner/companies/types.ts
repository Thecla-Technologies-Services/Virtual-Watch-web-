import type {
  CompanyIndustry,
  CompanyStatus,
  EnterpriseFeature,
  PortalOwnerCompanyDetailsDto,
  PortalOwnerCreateCompanyRequestDto,
  PortalOwnerUpdateCompanyRequestDto,
  SuspensionReason,
} from "@/services/portal-owner";

export type { CompanyStatus };

/** The minimum a company modal needs to know about its target. */
export interface CompanyRef {
  id: string;
  name: string;
}

export const STATUS_DOT: Record<CompanyStatus, string> = {
  Active: "bg-[#22C55E]",
  Trial: "bg-[#7C69EF]",
  Suspended: "bg-[#FFA940]",
  Expired: "bg-[#FF0E0E]",
  Inactive: "bg-slate-400",
};

export const STATUS_PILL: Record<CompanyStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700",
  Trial: "bg-purple-50 text-purple-700",
  Suspended: "bg-amber-50 text-amber-700",
  Expired: "bg-red-50 text-red-700",
  Inactive: "bg-slate-100 text-slate-600",
};

/** Statuses where the primary action is "Reinstate" rather than "Suspend". */
export function canReinstate(status?: CompanyStatus): boolean {
  return status === "Suspended" || status === "Inactive" || status === "Expired";
}

export const INDUSTRY_OPTIONS: { value: CompanyIndustry; label: string }[] = [
  { value: "DomiciliaryCare", label: "Domiciliary care" },
  { value: "ResidentialCare", label: "Residential care" },
  { value: "NursingHome", label: "Nursing home" },
  { value: "HomeHealthcare", label: "Home healthcare" },
  { value: "Other", label: "Other" },
];

export const SUSPENSION_REASONS: { value: SuspensionReason; label: string }[] = [
  { value: "UnpaidInvoice", label: "Non-payment / Overdue invoice" },
  { value: "PolicyViolation", label: "Policy violation" },
  { value: "SecurityConcern", label: "Security concern" },
  { value: "CustomerRequest", label: "Requested by client" },
  { value: "Other", label: "Other" },
];

export const ENTERPRISE_FEATURES: { value: EnterpriseFeature; label: string }[] = [
  { value: "EverythingInGrowth", label: "Everything in Growth" },
  { value: "MultipleDepartments", label: "Multiple departments" },
  { value: "AdvancedAnalytics", label: "Advanced analytics" },
  { value: "PayrollModule", label: "Payroll module" },
  { value: "DedicatedSupport", label: "Dedicated support" },
  { value: "CustomIntegrations", label: "Custom integrations" },
];

/**
 * Plan types sent to the API. The spec types planType as a free string; these
 * match the plan cards from /subscriptions/plans plus the free trial.
 */
export type PlanType = "FreeTrial" | "Starter" | "Growth" | "Business" | "Enterprise";

export const ADMIN_ROLES = ["Admin", "Company Admin", "Super Admin"];

export interface CompanyFormData {
  name: string;
  workspace: string;
  registrationNumber: string;
  industry: CompanyIndustry | "";
  contactEmail: string;
  contactPhone: string;
  website: string;
  address1: string;
  address2: string;
  postcode: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  adminRole: string;
  planType: string;
  enterpriseFeatures: EnterpriseFeature[];
}

export const EMPTY_COMPANY_FORM: CompanyFormData = {
  name: "",
  workspace: "",
  registrationNumber: "",
  industry: "",
  contactEmail: "",
  contactPhone: "",
  website: "",
  address1: "",
  address2: "",
  postcode: "",
  adminName: "",
  adminEmail: "",
  adminPhone: "",
  adminRole: "",
  planType: "Growth",
  enterpriseFeatures: [],
};

const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());

const isIndustry = (v?: string | null): v is CompanyIndustry =>
  INDUSTRY_OPTIONS.some((o) => o.value === v);

const isFeature = (v: string): v is EnterpriseFeature => ENTERPRISE_FEATURES.some((o) => o.value === v);

export function formFromCompany(c: PortalOwnerCompanyDetailsDto): CompanyFormData {
  return {
    name: c.companyName ?? "",
    workspace: c.workspaceSlug ?? "",
    registrationNumber: c.registrationNumber ?? "",
    industry: isIndustry(c.industry) ? c.industry : "",
    contactEmail: c.contactEmail ?? "",
    contactPhone: c.contactPhone ?? "",
    website: c.website ?? "",
    address1: c.billingAddress ?? "",
    address2: c.billingAddress2 ?? "",
    postcode: c.postcode ?? "",
    adminName: c.primaryAdminName ?? "",
    adminEmail: c.primaryAdminEmail ?? "",
    adminPhone: c.primaryAdminPhone ?? "",
    adminRole: "",
    planType: c.planType ?? "Growth",
    enterpriseFeatures: (c.customFeatures ?? []).filter(isFeature),
  };
}

export function createRequestFromForm(f: CompanyFormData): PortalOwnerCreateCompanyRequestDto {
  return {
    companyName: f.name.trim(),
    workspaceName: f.workspace.trim(),
    businessRegistrationNumber: blankToNull(f.registrationNumber),
    industry: f.industry || "Other",
    contactEmail: blankToNull(f.contactEmail),
    contactPhone: blankToNull(f.contactPhone),
    website: blankToNull(f.website),
    address1: blankToNull(f.address1),
    address2: blankToNull(f.address2),
    postcode: blankToNull(f.postcode),
    adminFullName: f.adminName.trim(),
    adminEmail: f.adminEmail.trim(),
    adminPhone: blankToNull(f.adminPhone),
    adminRole: blankToNull(f.adminRole),
    planType: f.planType,
    customFeatures: f.planType === "Enterprise" ? f.enterpriseFeatures : null,
  };
}

export function updateRequestFromForm(f: CompanyFormData): PortalOwnerUpdateCompanyRequestDto {
  return {
    companyName: f.name.trim(),
    businessRegistrationNumber: blankToNull(f.registrationNumber),
    industry: f.industry || "Other",
    contactEmail: blankToNull(f.contactEmail),
    contactPhone: blankToNull(f.contactPhone),
    website: blankToNull(f.website),
    address1: blankToNull(f.address1),
    address2: blankToNull(f.address2),
    postcode: blankToNull(f.postcode),
    planType: f.planType,
    customFeatures: f.planType === "Enterprise" ? f.enterpriseFeatures : null,
  };
}
