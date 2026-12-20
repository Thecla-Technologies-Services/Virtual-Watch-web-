import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Copy, Loader2 } from "lucide-react";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { STATUS_DOT, STATUS_PILL, canReinstate } from "@/components/portal-owner/companies/types";
import { SuspendCompanyModal } from "@/components/portal-owner/companies/SuspendCompanyModal";
import { CompanyInvoiceModal } from "@/components/portal-owner/companies/CompanyInvoiceModal";
import { ChangePlanModal } from "@/components/portal-owner/subscriptions/ChangePlanModal";
import type { CompanySubscription, SubscriptionPlan } from "@/components/portal-owner/subscriptions/types";
import { ResetPasswordModal } from "@/components/portal-owner/users/ResetPasswordModal";
import { OverviewTab } from "@/components/portal-owner/company-details/OverviewTab";
import { UsersTab } from "@/components/portal-owner/company-details/UsersTab";
import { BillingTab } from "@/components/portal-owner/company-details/BillingTab";
import { ActivityTab } from "@/components/portal-owner/company-details/ActivityTab";
import { SettingsTab } from "@/components/portal-owner/company-details/SettingsTab";
import { ErrorBlock, LoadingBlock, PlaceholderNotice } from "@/components/portal-owner/shared/QueryState";
import { errorMessage } from "@/lib/errors";
import { Toast } from "@/components/portal-owner/shared/Toast";
import { useToast } from "@/hooks/useToast";
import {
  useChangeCompanyPlan,
  useCompany,
  useReactivateCompany,
  useResetCompanyAdminPassword,
  useSubscriptionPlans,
  useSuspendCompany,
} from "@/hooks/portal-owner/useCompanies";
import { poKeys } from "@/hooks/portal-owner/queryKeys";
import { portalOwnerService } from "@/services/portal-owner";
import type { SuspensionReason } from "@/services/portal-owner";
import { formatDate, formatDateTime, labelize, orDash } from "@/lib/format";

type DetailTab = "Overview" | "Users" | "Billing" | "Support" | "Activity" | "Emails" | "Settings";

const DETAIL_TABS: DetailTab[] = ["Overview", "Users", "Billing", "Support", "Activity", "Emails", "Settings"];

export default function CompanyDetails() {
  const { id = "" } = useParams<{ id: string }>();
  const { toast, showToast } = useToast();

  const companyQuery = useCompany(id);
  const company = companyQuery.data;
  const plansQuery = useSubscriptionPlans();

  const [activeTab, setActiveTab] = useState<DetailTab>("Overview");
  const [activityUser, setActivityUser] = useState<{ id: string; name: string } | null>(null);
  const [isChangePlanOpen, setIsChangePlanOpen] = useState(false);
  const [isSuspendOpen, setIsSuspendOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const changePlan = useChangeCompanyPlan();
  const suspend = useSuspendCompany();
  const reactivate = useReactivateCompany();
  const resetPassword = useResetCompanyAdminPassword();

  // The shared Subscriptions modal works with its own plan/subscription shapes.
  const plans: SubscriptionPlan[] = useMemo(
    () =>
      (plansQuery.data ?? []).map((p) => ({
        id: p.planType ?? p.planId ?? "",
        name: p.name ?? labelize(p.planType),
        price: p.monthlyPrice ?? 0,
        userLimit: p.userLimitLabel ?? "",
        features: p.features ?? [],
        companiesCount: p.totalCompaniesSubscribed ?? 0,
      })),
    [plansQuery.data],
  );

  const subscriptionProxy: CompanySubscription | null = useMemo(
    () =>
      company
        ? {
            id,
            company: company.companyName ?? "",
            workspace: company.workspaceSlug ?? "",
            currentPlan: company.planName ?? "",
            startDate: formatDate(company.registeredAt),
            amount: String(company.subscriptionAmount ?? ""),
            nextRenewal: formatDate(company.nextBillingDate),
            status: (company.status === "Inactive" ? "Suspended" : company.status) ?? "Active",
          }
        : null,
    [id, company],
  );

  if (companyQuery.isLoading) {
    return <LoadingBlock label="Loading company…" className="bg-white rounded-2xl border border-slate-100/80" />;
  }
  if (companyQuery.isError || !company) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100/80">
        <ErrorBlock error={companyQuery.error ?? new Error("Company not found")} onRetry={() => companyQuery.refetch()} />
      </div>
    );
  }

  const name = company.companyName ?? "Company";
  const status = company.status;

  const handleSuspend = (_companyId: string, reason: SuspensionReason, notes: string) => {
    suspend.mutate(
      { companyId: id, body: { reason, notes: notes || null } },
      {
        onSuccess: () => {
          setIsSuspendOpen(false);
          showToast(`${name} has been suspended`);
        },
        onError: (err) => showToast(errorMessage(err, "Couldn't suspend the company"), "error"),
      },
    );
  };

  const handleReinstate = () =>
    reactivate.mutate(id, {
      onSuccess: () => showToast(`${name} has been reinstated`),
      onError: (err) => showToast(errorMessage(err, "Couldn't reinstate the company"), "error"),
    });

  const openActivityFor = (user: { id: string; name: string } | null) => {
    setActivityUser(user);
    setActiveTab("Activity");
  };

  return (
    <div className="space-y-5">
      <Breadcrumb
        pageTitle="USER MANAGEMENT"
        subtext={`${name} workspace`}
        activePage={name.toLowerCase()}
        breadcrumbs={[{ label: "", path: "/portal-owner/companies" }]}
      />

      <Toast toast={toast} />

      {/* Company Header & Tabs Banner */}
      <div className="bg-white rounded-2xl px-6 pt-5 pb-2 border border-slate-100/80 ">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] leading-4">
              {company.companyCode && (
                <span className="font-semibold text-[#37AADF] inline-flex items-center gap-1.5">
                  ID: {company.companyCode}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(company.companyCode!).catch(() => {});
                      showToast(`Copied ID ${company.companyCode} to clipboard`);
                    }}
                    aria-label="Copy company ID"
                    className="text-slate-400 hover:text-[#37AADF] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </span>
              )}

              {status && (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium ${STATUS_PILL[status]}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[status]}`} />
                  {status}
                </span>
              )}

              {(company.planName || company.planType) && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                  {company.planName ?? labelize(company.planType)} plan
                </span>
              )}
            </div>

            <h2 className="text-[18px] font-bold text-[#2E3A59]">{name}</h2>

            <p className="text-[12px] text-slate-400">
              {[labelize(company.industry), company.billingAddress].filter((v) => v && v !== "—").join(" · ")}
              {" · "}
              <span className="font-semibold text-[#2E3A59]">Since {formatDate(company.registeredAt)}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsChangePlanOpen(true)}
              className="h-9 px-4 rounded-full bg-[#FDE68A] hover:bg-[#FCD34D] text-[#92400E] text-[12px] font-semibold transition-colors cursor-pointer"
            >
              Change plan
            </button>

            {canReinstate(status) ? (
              <button
                type="button"
                onClick={handleReinstate}
                disabled={reactivate.isPending}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-[12px] font-semibold transition-colors cursor-pointer"
              >
                {reactivate.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Reinstate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsSuspendOpen(true)}
                className="h-9 px-4 rounded-full bg-[#FF0000] hover:bg-red-700 text-white text-[12px] font-semibold transition-colors cursor-pointer"
              >
                Suspend
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
          {DETAIL_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  if (tab === "Activity") setActivityUser(null);
                  setActiveTab(tab);
                }}
                className={`px-4 py-2.5 rounded-t-lg text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive ? "bg-[#EBF6FC] text-[#37AADF] font-semibold" : "text-slate-500 hover:text-[#2E3A59]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "Overview" && (
        <OverviewTab
          companyId={id}
          onSwitchTab={(t) => setActiveTab(t)}
          onChangePlan={() => setIsChangePlanOpen(true)}
          onResetPassword={() => setIsResetOpen(true)}
        />
      )}

      {activeTab === "Users" && (
        <UsersTab companyId={id} onViewActivity={(user) => openActivityFor(user)} onToast={showToast} />
      )}

      {activeTab === "Billing" && (
        <BillingTab companyId={id} onChangePlan={() => setIsChangePlanOpen(true)} onToast={showToast} />
      )}

      {activeTab === "Support" && <PlaceholderSection companyId={id} section="support-tickets" />}

      {activeTab === "Activity" && (
        <ActivityTab companyId={id} user={activityUser} onClearUser={() => setActivityUser(null)} />
      )}

      {activeTab === "Emails" && <PlaceholderSection companyId={id} section="emails" />}

      {activeTab === "Settings" && (
        <SettingsTab
          companyId={id}
          onChangePlan={() => setIsChangePlanOpen(true)}
          onResetPassword={() => setIsResetOpen(true)}
          onSuspend={() => setIsSuspendOpen(true)}
          onSendInvoice={() => setIsInvoiceOpen(true)}
          onSwitchTab={(t) => setActiveTab(t)}
          onToast={showToast}
        />
      )}

      {/* Shared Modals */}
      <ChangePlanModal
        isOpen={isChangePlanOpen}
        onClose={() => setIsChangePlanOpen(false)}
        subscription={subscriptionProxy}
        plans={plans}
        onConfirm={(_subId, newPlan, details) =>
          changePlan.mutate(
            { companyId: id, body: { planType: newPlan.id, ...details } },
            {
              onSuccess: () => showToast(`${name} moved to the ${newPlan.name} plan`),
              onError: (err) => showToast(errorMessage(err, "Couldn't change the plan"), "error"),
            },
          )
        }
      />

      <SuspendCompanyModal
        key={isSuspendOpen ? "open" : "closed"}
        isOpen={isSuspendOpen}
        onClose={() => setIsSuspendOpen(false)}
        company={{ id, name }}
        onConfirm={handleSuspend}
        isSubmitting={suspend.isPending}
      />

      <ResetPasswordModal
        key={isResetOpen ? "reset-open" : "reset-closed"}
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        user={{ email: company.primaryAdminEmail ?? "the company administrator" }}
        onConfirm={() => resetPassword.mutateAsync(id)}
      />

      <CompanyInvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        companyId={isInvoiceOpen ? id : null}
        invoiceId={company.latestInvoiceId}
      />
    </div>
  );
}

/** Support and Emails tabs: the backend returns a placeholder until those modules exist. */
function PlaceholderSection({ companyId, section }: { companyId: string; section: "support-tickets" | "emails" }) {
  const query = useQuery({
    queryKey: poKeys.companies.workspace(companyId, section),
    queryFn: () =>
      section === "emails"
        ? portalOwnerService.companyWorkspace.emails(companyId)
        : portalOwnerService.companyWorkspace.supportTickets(companyId),
  });
  const title = section === "emails" ? "Emails" : "Support tickets";

  if (query.isLoading) return <LoadingBlock className="bg-white rounded-2xl border border-slate-100/80" />;
  if (query.isError) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100/80">
        <ErrorBlock error={query.error} onRetry={() => query.refetch()} />
      </div>
    );
  }

  const data = query.data;
  const items = (data?.items ?? []) as Array<Record<string, unknown>>;
  if (data?.isPlaceholder || items.length === 0) {
    return (
      <PlaceholderNotice
        title={data?.isPlaceholder ? `${title} aren't available yet` : `No ${title.toLowerCase()}`}
        note={data?.isPlaceholder ? data.placeholderNote : `This company has no ${title.toLowerCase()} yet.`}
      />
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100/80">
      <div className="divide-y divide-slate-100">
        {items.map((item, i) => (
          <div key={i} className="py-3 flex items-center justify-between gap-4 text-[13px]">
            <div className="min-w-0">
              <p className="font-medium text-[#2E3A59] truncate">{orDash((item.title ?? item.subject) as string)}</p>
              <p className="text-[11px] text-slate-400">
                {formatDateTime((item.createdAt ?? item.sentAt) as string)}
                {item.recipientEmail ? ` · ${item.recipientEmail as string}` : ""}
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold shrink-0">
              {orDash((item.status ?? item.category) as string)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
