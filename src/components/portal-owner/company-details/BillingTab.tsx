import { useState } from "react";
import { Check, Loader2, MoreVertical, Search, Upload } from "lucide-react";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import {
  useCompanyBilling,
  useCompanyInvoice,
  useCompanyInvoices,
  useRenewCompanySubscription,
} from "@/hooks/portal-owner/useCompanies";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { portalOwnerService } from "@/services/portal-owner";
import { formatDate, formatMoney, labelize, orDash } from "@/lib/format";
import { InvoiceDetailsModal } from "../shared/InvoiceDetailsModal";
import { ErrorBlock, LoadingBlock, Pagination } from "../shared/QueryState";
import { errorMessage } from "@/lib/errors";

interface BillingTabProps {
  companyId: string;
  onChangePlan: () => void;
  onToast: (message: string, tone?: "success" | "error") => void;
}

const PAGE_SIZE = 10;

const statusDot = (status?: string | null) => {
  const s = status?.toLowerCase();
  if (s === "paid" || s === "active") return "bg-[#22C55E]";
  if (s === "refund" || s === "refunded" || s === "cancelled" || s === "expired") return "bg-[#EF4444]";
  return "bg-[#F59E0B]";
};

export function BillingTab({ companyId, onChangePlan, onToast }: BillingTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const search = useDebouncedValue(searchQuery.trim());
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewInvoiceId, setViewInvoiceId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const billingQuery = useCompanyBilling(companyId);
  const invoicesQuery = useCompanyInvoices(companyId, { search: search || undefined, page, pageSize: PAGE_SIZE });
  const invoiceQuery = useCompanyInvoice(companyId, viewInvoiceId, Boolean(viewInvoiceId));
  const renew = useRenewCompanySubscription();

  const billing = billingQuery.data;
  const invoices = invoicesQuery.data?.data ?? [];

  const allSelected = invoices.length > 0 && invoices.every((i) => selectedIds.includes(i.invoiceId ?? ""));
  const toggleAll = () => setSelectedIds(allSelected ? [] : invoices.map((i) => i.invoiceId ?? ""));
  const toggleOne = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const handleRenew = () =>
    renew.mutate(companyId, {
      onSuccess: (b) => onToast(`Subscription renewed${b.nextRenewalDate ? ` until ${formatDate(b.nextRenewalDate)}` : ""}`),
      onError: (err) => onToast(errorMessage(err, "Couldn't renew the subscription"), "error"),
    });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await portalOwnerService.companyWorkspace.exportInvoices(companyId);
    } catch (err) {
      onToast(errorMessage(err, "Export failed"), "error");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = async (invoiceId: string) => {
    setDownloadingId(invoiceId);
    try {
      await portalOwnerService.companyWorkspace.downloadInvoicePdf(companyId, invoiceId);
    } catch (err) {
      onToast(errorMessage(err, "Couldn't download the PDF"), "error");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top 2 Cards */}
      {billingQuery.isLoading ? (
        <LoadingBlock className="bg-white rounded-2xl border border-slate-100/80" />
      ) : billingQuery.isError || !billing ? (
        <div className="bg-white rounded-2xl border border-slate-100/80">
          <ErrorBlock error={billingQuery.error} onRetry={() => billingQuery.refetch()} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-100/80  flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Current subscription</h3>
                {billing.status && (
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2E3A59]">
                    <span className={`w-2 h-2 rounded-full ${statusDot(billing.status)}`} />
                    {billing.status}
                  </span>
                )}
              </div>

              <div className="flex items-baseline justify-between mb-3">
                <span className="text-[15px] font-semibold text-[#2E3A59]">
                  {billing.planName ?? labelize(billing.planType)}
                </span>
                <div>
                  <span className="text-[20px] font-bold text-[#2E3A59]">
                    {billing.priceFormatted ?? formatMoney(billing.amount, billing.currency ?? "GBP")}
                  </span>
                  {billing.billingCycle && (
                    <span className="text-[12px] text-slate-400"> /{labelize(billing.billingCycle).toLowerCase()}</span>
                  )}
                </div>
              </div>

              {billing.features && billing.features.length > 0 && (
                <ul className="space-y-1.5 text-[12px] text-slate-500 mb-4">
                  {billing.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      {labelize(feat)}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleRenew}
                disabled={renew.isPending}
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-[#37AADF] hover:bg-[#2F99CA] disabled:opacity-60 text-white text-[12px] font-medium transition-colors cursor-pointer"
              >
                {renew.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Renew
              </button>
              <button
                type="button"
                onClick={onChangePlan}
                className="h-9 px-5 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 text-[#2E3A59] text-[12px] font-medium transition-colors cursor-pointer"
              >
                Change plan
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100/80 ">
            <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59] mb-4">Invoice details</h3>
            <div className="space-y-3 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Subscription status</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[#2E3A59]">
                  <span className={`w-2 h-2 rounded-full ${statusDot(billing.status)}`} />
                  {orDash(billing.status)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Current period</span>
                <span className="font-medium text-[#2E3A59]">
                  {billing.currentPeriodStart || billing.currentPeriodEnd
                    ? `${formatDate(billing.currentPeriodStart)} – ${formatDate(billing.currentPeriodEnd)}`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Next renewal</span>
                <span className="font-medium text-[#2E3A59]">{formatDate(billing.nextRenewalDate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Days remaining</span>
                <span className="font-medium text-[#2E3A59]">
                  {billing.daysRemaining !== undefined ? `${billing.daysRemaining} days` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Payment method</span>
                <span className="font-medium text-[#2E3A59]">{orDash(billing.paymentMethodMasked)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Billing History */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100/80 ">
        <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59] mb-4">Billing history</h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F4F6F9] text-[13px] text-[#2E3A59] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#37AADF]/30"
            />
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="h-10 px-4 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 disabled:opacity-60 text-[#2E3A59] text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-slate-500" />}
            <span>Export</span>
          </button>
        </div>

        {invoicesQuery.isLoading ? (
          <LoadingBlock label="Loading invoices…" />
        ) : invoicesQuery.isError ? (
          <ErrorBlock error={invoicesQuery.error} onRetry={() => invoicesQuery.refetch()} />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${invoicesQuery.isPlaceholderData ? "opacity-60" : ""}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[12px] font-semibold text-[#2E3A59]">
                    <th className="py-3.5 pl-3 pr-2 w-10">
                      <button
                        type="button"
                        onClick={toggleAll}
                        aria-label="Select all invoices"
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                          allSelected ? "bg-[#37AADF] border-[#37AADF] text-white" : "border-slate-300 bg-white"
                        }`}
                      >
                        {allSelected && <Check className="w-3 h-3" />}
                      </button>
                    </th>
                    <th className="py-3.5 px-3">Invoice</th>
                    <th className="py-3.5 px-3">Date</th>
                    <th className="py-3.5 px-3">Amount</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 pl-2 pr-3 w-12 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px] text-[#2E3A59]">
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                        {search ? "No invoices match your search." : "No invoices yet."}
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv) => {
                      const id = inv.invoiceId ?? "";
                      const isSelected = selectedIds.includes(id);
                      return (
                        <tr key={id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 pl-3 pr-2">
                            <button
                              type="button"
                              onClick={() => toggleOne(id)}
                              aria-label={`Select ${inv.invoiceNumber}`}
                              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                isSelected ? "bg-[#37AADF] border-[#37AADF] text-white" : "border-slate-300 bg-white"
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                            </button>
                          </td>
                          <td className="py-3.5 px-3 font-medium whitespace-nowrap">{orDash(inv.invoiceNumber)}</td>
                          <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                            {inv.dateFormatted ?? formatDate(inv.date)}
                          </td>
                          <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                            {inv.amountFormatted ?? formatMoney(inv.amount, inv.currency ?? "GBP")}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2 text-slate-600">
                              <span className={`w-2 h-2 rounded-full ${statusDot(inv.status)}`} />
                              {orDash(inv.status)}
                            </span>
                          </td>
                          <td className="py-3.5 pl-2 pr-3 text-right">
                            {downloadingId === id ? (
                              <Loader2 className="w-4 h-4 animate-spin text-slate-400 inline-block" />
                            ) : (
                              <Dropdown
                                align="right"
                                trigger={
                                  <span className="w-8 h-8 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 inline-flex items-center justify-center text-slate-500">
                                    <MoreVertical className="w-4 h-4" />
                                  </span>
                                }
                              >
                                <DropdownItem onClick={() => setViewInvoiceId(id)}>View invoice</DropdownItem>
                                <DropdownItem onClick={() => handleDownload(id)}>Download PDF</DropdownItem>
                              </Dropdown>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={invoicesQuery.data?.pageNumber ?? page}
              pageSize={invoicesQuery.data?.pageSize ?? PAGE_SIZE}
              totalRecords={invoicesQuery.data?.totalRecords ?? 0}
              totalPages={invoicesQuery.data?.totalPages ?? 1}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <InvoiceDetailsModal
        isOpen={Boolean(viewInvoiceId)}
        onClose={() => setViewInvoiceId(null)}
        invoice={invoiceQuery.data}
        isLoading={invoiceQuery.isLoading}
        error={invoiceQuery.error}
        onRetry={() => invoiceQuery.refetch()}
        actions={
          <button
            type="button"
            onClick={() => viewInvoiceId && handleDownload(viewInvoiceId)}
            disabled={downloadingId !== null}
            className="inline-flex items-center gap-2 rounded-full bg-[#37AADF] hover:bg-[#2F99CA] disabled:opacity-60 text-white px-6 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
          >
            {downloadingId && <Loader2 size={14} className="animate-spin" />}
            Download PDF
          </button>
        }
      />
    </div>
  );
}
