import { useState } from "react";
import { Building2, ChevronRight, Copy, CreditCard, FileText, KeyRound, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useCompanySettings, useUpdateCompanyStatus } from "@/hooks/portal-owner/useCompanies";
import { labelize, orDash } from "@/lib/format";
import { ErrorBlock, LoadingBlock } from "../shared/QueryState";
import { errorMessage } from "@/lib/errors";
import { canReinstate } from "../companies/types";

interface SettingsTabProps {
  companyId: string;
  onChangePlan: () => void;
  onResetPassword: () => void;
  onSuspend: () => void;
  onSendInvoice: () => void;
  onSwitchTab: (tab: "Billing") => void;
  onToast: (message: string, tone?: "success" | "error") => void;
}

export function SettingsTab({
  companyId,
  onChangePlan,
  onResetPassword,
  onSuspend,
  onSendInvoice,
  onSwitchTab,
  onToast,
}: SettingsTabProps) {
  const query = useCompanySettings(companyId);
  const updateStatus = useUpdateCompanyStatus();
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  if (query.isLoading) return <LoadingBlock className="bg-white rounded-2xl border border-slate-100/80" />;
  if (query.isError || !query.data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100/80">
        <ErrorBlock error={query.error} onRetry={() => query.refetch()} />
      </div>
    );
  }

  const s = query.data;
  const inactive = s.status === "Inactive";

  const accountActions = [
    { label: "Change subscription plan", icon: CreditCard, onClick: onChangePlan },
    { label: "Update payment method", icon: Building2, onClick: () => onSwitchTab("Billing") },
    { label: "Reset admin password", icon: KeyRound, onClick: onResetPassword },
    { label: "Send manual invoice", icon: FileText, onClick: onSendInvoice },
  ];

  const handleDeactivate = () =>
    updateStatus.mutate(
      { companyId, body: { status: "Inactive", reason: "Deactivated by portal owner" } },
      {
        onSuccess: () => {
          setConfirmDeactivate(false);
          onToast(`${s.companyName ?? "Company"} has been deactivated`);
        },
        onError: (err) => onToast(errorMessage(err, "Couldn't deactivate the company"), "error"),
      },
    );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Column */}
      <div className="lg:col-span-7 space-y-5">
        {/* Workspace */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59] mb-4">Workspace</h3>
          <div className="bg-[#F8FAFC] rounded-xl p-4 space-y-2.5 text-[12px]">
            {[
              { label: "Workspace", value: orDash(s.workspaceSlug) },
              { label: "Login URL", value: orDash(s.loginUrl), copy: s.loginUrl },
              { label: "Status", value: orDash(s.status) },
              { label: "Plan", value: s.planName ?? labelize(s.planType) },
              { label: "User limit", value: s.userLimitLabel ?? (s.userLimit ? `${s.userLimit} users` : "Unlimited") },
              { label: "Industry", value: labelize(s.industry) },
              { label: "Contact email", value: orDash(s.contactEmail) },
              { label: "Contact phone", value: orDash(s.contactPhone) },
              { label: "Website", value: orDash(s.website) },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4">
                <span className="text-slate-400">{row.label}</span>
                <span className="font-medium text-[#2E3A59] text-right break-all inline-flex items-center gap-1.5">
                  {row.value}
                  {row.copy && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(row.copy!).catch(() => {});
                        onToast("Copied to clipboard");
                      }}
                      aria-label={`Copy ${row.label}`}
                      className="text-[#37AADF] hover:text-[#2F99CA] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Custom features */}
        {s.customFeatures && s.customFeatures.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59] mb-3">Custom features</h3>
            <div className="flex flex-wrap gap-2">
              {s.customFeatures.map((f) => (
                <span key={f} className="px-2.5 py-1 rounded-full bg-[#EBF6FC] text-[#37AADF] text-[11px] font-semibold">
                  {labelize(f)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Column */}
      <div className="lg:col-span-5 space-y-5">
        {/* Account Actions */}
        <div className="bg-white rounded-2xl p-5 border border-[#A7F3D0] ">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59] mb-3">Account actions</h3>
          <div className="bg-[#F8FAFC] rounded-xl divide-y divide-slate-100">
            {accountActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={action.onClick}
                  className="w-full px-4 py-3 flex items-center justify-between text-[12px] font-medium text-[#2E3A59] hover:bg-slate-100/70 first:rounded-t-xl last:rounded-b-xl transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-slate-400" />
                    {action.label}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100/80  space-y-5">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Danger zone</h3>

          {!canReinstate(s.status) && (
            <div className="space-y-2.5 pb-4 border-b border-slate-100">
              <p className="text-[13px] font-semibold text-[#2E3A59]">Suspend company</p>
              <p className="text-[11px] text-slate-400">Blocks access while preserving all data.</p>
              <button
                type="button"
                onClick={onSuspend}
                className="h-9 px-5 rounded-full bg-[#FF0000] hover:bg-red-700 text-white text-[12px] font-semibold transition-colors cursor-pointer"
              >
                Suspend account
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            <p className="text-[13px] font-semibold text-[#2E3A59]">Archive company</p>
            <p className="text-[11px] text-slate-400">
              {inactive
                ? "This workspace is deactivated. Use Reinstate at the top of the page to restore it."
                : "Deactivates workspace. Cannot be undone easily."}
            </p>
            {!inactive && (
              <button
                type="button"
                onClick={() => setConfirmDeactivate(true)}
                className="h-9 px-5 rounded-full bg-[#FF0000] hover:bg-red-700 text-white text-[12px] font-semibold transition-colors cursor-pointer"
              >
                Deactivate account
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={confirmDeactivate} onClose={() => setConfirmDeactivate(false)} width="md" height="lg">
        <div className="px-2 pb-1">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-[15px] font-bold text-slate-800">Deactivate company</h2>
          </div>
          <p className="pt-5 pb-4 text-[13px] text-slate-600">
            Deactivate <span className="font-bold text-slate-800">{s.companyName}</span>? Its users will lose access
            to the workspace until it is reinstated.
          </p>
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={updateStatus.isPending}
              className="inline-flex items-center gap-2 rounded-full bg-[#EF4444] hover:bg-red-600 disabled:opacity-60 text-white px-6 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
            >
              {updateStatus.isPending && <Loader2 size={14} className="animate-spin" />}
              Yes, deactivate
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeactivate(false)}
              className="rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 text-slate-700 px-6 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
