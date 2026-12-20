import { useCompanyOverview } from "@/hooks/portal-owner/useCompanies";
import { ErrorBlock, LoadingBlock } from "../shared/QueryState";
import { STATUS_PILL } from "../companies/types";
import {
  formatDate,
  formatMoney,
  formatPercentChange,
  formatRelative,
  initialsOf,
  labelize,
  orDash,
} from "@/lib/format";

interface OverviewTabProps {
  companyId: string;
  onSwitchTab: (tab: "Billing" | "Support" | "Emails") => void;
  onChangePlan: () => void;
  onEditCompany?: () => void;
  onResetPassword?: () => void;
}

function Delta({ value }: { value?: number }) {
  if (value === undefined || value === null) return null;
  const up = value >= 0;
  return (
    <p className={`text-[11px] leading-2.5 font-medium ${up ? "text-[#16A34A]" : "text-[#EF4444]"}`}>
      {up ? "↑" : "↓"} {formatPercentChange(Math.abs(value)).replace("+", "")} vs last month
    </p>
  );
}

export function OverviewTab({ companyId, onSwitchTab, onChangePlan, onEditCompany, onResetPassword }: OverviewTabProps) {
  const query = useCompanyOverview(companyId);

  if (query.isLoading) return <LoadingBlock className="bg-white rounded-2xl border border-slate-100/80" />;
  if (query.isError || !query.data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100/80">
        <ErrorBlock error={query.error} onRetry={() => query.refetch()} />
      </div>
    );
  }

  const o = query.data;
  const info = o.companyInformation;
  const admin = o.companyAdministrator;
  const sub = o.subscription;
  const breakdown = o.userBreakdown;
  const growth = o.userGrowth12Months;
  const tickets = o.openSupportTickets;
  const emails = o.recentEmails;
  const statusPill = o.status ? STATUS_PILL[o.status] : "bg-slate-100 text-slate-600";

  // 12-month cumulative user growth line.
  const points = growth?.monthlyPoints ?? [];
  const values = points.map((p) => p.cumulativeUsers ?? 0);
  const maxVal = Math.max(1, ...values);
  const chartW = 520;
  const chartH = 90;
  const coords = values.map((val, idx) => ({
    x: values.length > 1 ? (idx / (values.length - 1)) * chartW : chartW / 2,
    y: chartH - (val / maxVal) * (chartH - 16) - 8,
  }));
  const linePath = coords.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = coords.length ? `${linePath} L${chartW},${chartH} L0,${chartH} Z` : "";

  const activePct = Math.round(breakdown?.activePercentage ?? 0);

  return (
    <div className="space-y-5">
      {/* Top 6 KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-100/80">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Total users</p>
          <p className="text-[22px] font-bold text-[#2E3A59] mt-1">{o.totalUsers?.count ?? 0}</p>
          <p className="text-[11px] text-slate-400">{o.totalUsers?.activeCount ?? 0} active</p>
          <Delta value={o.totalUsers?.monthOverMonthChangePercent} />
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100/80 ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Active users</p>
          <p className="text-[22px] font-bold text-[#16A34A] mt-1">{o.activeUsers?.count ?? 0}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Last {o.activeUsers?.windowDays ?? 30} days</p>
          <Delta value={o.activeUsers?.monthOverMonthChangePercent} />
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100/80 ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">DAU</p>
          <p className="text-[22px] font-bold text-[#37AADF] mt-1">{o.dailyActiveUsers?.count ?? 0}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Daily active users</p>
          <Delta value={o.dailyActiveUsers?.monthOverMonthChangePercent} />
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100/80 ">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Plan</p>
            {(o.plan?.status ?? o.status) && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] leading-2.5 font-semibold ${statusPill}`}>
                {o.plan?.status ?? o.status}
              </span>
            )}
          </div>
          <p className="text-[20px] font-bold text-[#A855F7] mt-1">
            {o.plan?.planName ?? o.planName ?? labelize(o.planType)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">{orDash(o.plan?.priceFormatted)}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100/80 ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">CSAT score</p>
          {o.csat && !o.csat.isPlaceholder ? (
            <>
              <p className="text-[22px] font-bold text-[#F59E0B] mt-1">
                {o.csat.score}/{o.csat.outOf ?? 5}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">NPS {o.csat.npsScore ?? "—"}</p>
            </>
          ) : (
            <>
              <p className="text-[22px] font-bold text-slate-300 mt-1">—</p>
              <p className="text-[11px] text-slate-400 mt-1">Not tracked yet</p>
            </>
          )}
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100/80 ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Lifetime revenue</p>
          <p className="text-[22px] font-bold text-[#16A34A] mt-1">
            {o.lifetimeRevenue?.formattedAmount ??
              formatMoney(o.lifetimeRevenue?.totalAmount ?? 0, o.lifetimeRevenue?.currency ?? "GBP")}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {o.lifetimeRevenue?.invoiceCount ?? 0} invoice{o.lifetimeRevenue?.invoiceCount === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Company Information */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Company information</h3>
              {onEditCompany && (
                <button
                  type="button"
                  onClick={onEditCompany}
                  className="px-3.5 py-1 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>

            <div className="bg-[#F8FAFC] rounded-xl p-4 space-y-2.5 text-[12px]">
              {[
                { label: "Company ID", value: orDash(info?.companyCode ?? o.companyCode) },
                { label: "Workspace", value: orDash(info?.workspaceUrl ?? o.loginUrl) },
                { label: "Industry", value: labelize(info?.industry ?? o.industry) },
                { label: "Reg. number", value: orDash(info?.registrationNumber) },
                { label: "Address", value: orDash(info?.address ?? o.address) },
                { label: "Phone", value: orDash(info?.phone) },
                { label: "Website", value: orDash(info?.website) },
                { label: "Joined", value: formatDate(info?.joinedAt ?? o.joinedAt) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4">
                  <span className="text-slate-400">{row.label}</span>
                  <span className="font-medium text-[#2E3A59] text-right break-all">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Company Administrator */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Company administrator</h3>
              <button
                type="button"
                onClick={onResetPassword}
                className="px-3.5 py-1 rounded-full bg-[#FDE68A] hover:bg-[#FCD34D] text-[#92400E] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Reset password
              </button>
            </div>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#EBF6FC] text-[#37AADF] font-bold text-[13px] flex items-center justify-center shrink-0">
                {admin?.initials || initialsOf(admin?.fullName)}
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#2E3A59]">{orDash(admin?.fullName)}</p>
                <p className="text-[11px] text-slate-400">{orDash(admin?.role)}</p>
              </div>
            </div>

            <div className="bg-[#F8FAFC] rounded-xl p-4 space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Email</span>
                <span className="font-medium text-[#2E3A59]">{orDash(admin?.email)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Phone</span>
                <span className="font-medium text-[#2E3A59]">{orDash(admin?.phone)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Last login</span>
                <span className="font-medium text-[#2E3A59]">{formatRelative(admin?.lastLoginAt)}</span>
              </div>
            </div>
          </div>

          {/* User Growth */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">User growth (12 months)</h3>
              {growth?.yearOverYearGrowthPercent !== undefined && (
                <span
                  className={`text-[12px] font-semibold ${
                    growth.yearOverYearGrowthPercent >= 0 ? "text-[#16A34A]" : "text-[#EF4444]"
                  }`}
                >
                  {formatPercentChange(growth.yearOverYearGrowthPercent)} YoY
                </span>
              )}
            </div>

            {points.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-slate-400">No growth data yet</p>
            ) : (
              <div className="w-full">
                <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-28 overflow-visible" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="userGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22C55E" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#22C55E" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <path d={areaPath} fill="url(#userGrowthGrad)" />
                  <path d={linePath} fill="none" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {coords.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="6" fill="transparent">
                      <title>
                        {points[i].label}: {values[i]} users (+{points[i].newUsers ?? 0})
                      </title>
                    </circle>
                  ))}
                </svg>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                  {points.map((p, i) => (
                    <span key={i}>{p.label}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Subscription */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Subscription</h3>
              {sub?.status && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#16A34A] text-[11px] font-semibold">
                  {sub.status}
                </span>
              )}
            </div>

            <p className="text-[16px] font-bold text-[#2E3A59]">{sub?.planName ?? labelize(sub?.planType)} plan</p>
            <p className="text-[12px] text-slate-400 mt-0.5 mb-3">
              {orDash(sub?.priceSummary)}
              {sub?.billingCycle ? ` · ${labelize(sub.billingCycle)}` : ""}
            </p>

            <div className="bg-[#F8FAFC] rounded-xl p-3.5 space-y-2 text-[12px] mb-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Renewal date</span>
                <span className="font-medium text-[#2E3A59]">{formatDate(sub?.renewalDate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Next invoice</span>
                <span className="font-medium text-[#2E3A59]">
                  {sub?.nextInvoiceDate
                    ? `${formatMoney(sub.nextInvoiceAmount ?? 0)} on ${formatDate(sub.nextInvoiceDate)}`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Payment method</span>
                <span className="font-medium text-[#2E3A59]">{orDash(sub?.paymentMethodMasked)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onSwitchTab("Billing")}
                className="h-9 rounded-full bg-[#37AADF] hover:bg-[#2F99CA] text-white text-[12px] font-medium transition-colors cursor-pointer"
              >
                View billing
              </button>
              <button
                type="button"
                onClick={onChangePlan}
                className="h-9 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 text-[#2E3A59] text-[12px] font-medium transition-colors cursor-pointer"
              >
                Change plan
              </button>
            </div>
          </div>

          {/* User Breakdown */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59] mb-4">User breakdown</h3>

            <div className="flex items-center gap-6">
              <div className="relative w-16 h-16 shrink-0">
                <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
                  <circle cx="18" cy="18" r="15" fill="none" stroke="#F1F5F9" strokeWidth="4" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="4"
                    pathLength={100}
                    strokeDasharray={`${activePct} 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold text-[#2E3A59]">
                  {activePct}%
                </span>
              </div>

              <div className="flex-1 space-y-1.5 text-[12px]">
                {[
                  { label: "Active", value: breakdown?.active, dot: "bg-[#22C55E]" },
                  { label: "Disabled", value: breakdown?.disabled, dot: "bg-[#EF4444]" },
                  { label: "Invited", value: breakdown?.invited, dot: "bg-[#F59E0B]" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-slate-500">
                      <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                      {row.label}
                    </span>
                    <span className="font-semibold text-[#2E3A59]">{row.value ?? 0}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Open Support Tickets */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Open support tickets</h3>
              <button
                type="button"
                onClick={() => onSwitchTab("Support")}
                className="text-[12px] font-semibold text-[#16A34A] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {tickets?.isPlaceholder || !tickets?.items?.length ? (
              <p className="py-4 text-[12px] text-slate-400">
                {tickets?.isPlaceholder ? tickets.placeholderNote || "Support tickets aren't available yet." : "No open tickets."}
              </p>
            ) : (
              <div className="space-y-3">
                {tickets.items.map((t, i) => (
                  <div
                    key={t.ticketCode ?? i}
                    className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-50 last:border-0"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {t.category && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold shrink-0 mt-0.5 bg-[#EFF6FF] text-[#37AADF] uppercase">
                          {t.category}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[#2E3A59] truncate">{orDash(t.title)}</p>
                        <p className="text-[11px] text-slate-400">
                          {t.ticketCode} · {formatRelative(t.createdAt)}
                        </p>
                      </div>
                    </div>
                    {t.priority && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 bg-[#FEF3C7] text-[#D97706]">
                        {t.priority}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Emails */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Recent emails</h3>
              <button
                type="button"
                onClick={() => onSwitchTab("Emails")}
                className="text-[12px] font-semibold text-[#16A34A] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {emails?.isPlaceholder || !emails?.items?.length ? (
              <p className="py-4 text-[12px] text-slate-400">
                {emails?.isPlaceholder ? emails.placeholderNote || "Email history isn't available yet." : "No emails sent yet."}
              </p>
            ) : (
              <div className="space-y-3">
                {emails.items.map((em, i) => (
                  <div
                    key={em.emailId ?? i}
                    className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-50 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#2E3A59] truncate">{orDash(em.subject)}</p>
                      <p className="text-[11px] text-slate-400">{formatRelative(em.sentAt)}</p>
                    </div>
                    {em.category && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 bg-[#FEF3C7] text-[#D97706]">
                        {em.category}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
