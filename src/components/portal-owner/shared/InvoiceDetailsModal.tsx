import type { ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import type { PortalOwnerCompanyInvoiceDto } from "@/services/portal-owner";
import { formatDate, formatMoney, orDash } from "@/lib/format";
import { ErrorBlock, LoadingBlock } from "./QueryState";

const STATUS_BADGE: Record<string, string> = {
  paid: "bg-[#E8F8EE] text-[#22C55E]",
  overdue: "bg-[#FEF7E6] text-[#F59E0B]",
  pending: "bg-[#FEF7E6] text-[#F59E0B]",
  unpaid: "bg-[#FEF7E6] text-[#F59E0B]",
  refund: "bg-[#FEF2F2] text-[#EF4444]",
  refunded: "bg-[#FEF2F2] text-[#EF4444]",
};

interface InvoiceDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: PortalOwnerCompanyInvoiceDto | undefined;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Buttons placed before "Close" in the footer. */
  actions?: ReactNode;
  /** Shown above the footer, e.g. a "sent" confirmation. */
  banner?: ReactNode;
}

/** Read-only invoice preview, laid out like the original invoice modals. */
export function InvoiceDetailsModal({
  isOpen,
  onClose,
  invoice,
  isLoading,
  error,
  onRetry,
  actions,
  banner,
}: InvoiceDetailsModalProps) {
  const money = (amount?: number, formatted?: string | null) =>
    formatted || formatMoney(amount, invoice?.currency || "GBP");

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="lg" height="3xl">
      <div className="px-2 pb-2">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-[15px] font-bold text-slate-800">
            Invoice{invoice?.invoiceNumber ? ` - ${invoice.invoiceNumber}` : ""}
          </h2>
        </div>

        {isLoading ? (
          <LoadingBlock label="Loading invoice…" />
        ) : error || !invoice ? (
          <ErrorBlock error={error ?? new Error("Invoice not found")} onRetry={onRetry} />
        ) : (
          <>
            {/* Issuer & Invoice Number */}
            <div className="flex items-start justify-between gap-4 pt-5 pb-4">
              <div>
                <p className="text-[13.5px] font-bold text-slate-800 leading-tight">
                  {orDash(invoice.issuerName)}
                </p>
                <p className="text-[11.5px] text-slate-400">{invoice.issuerEmail}</p>
              </div>

              <div className="text-right">
                <p className="text-[11px] text-slate-400">Invoice number</p>
                <p className="text-[13px] font-bold text-slate-800">{orDash(invoice.invoiceNumber)}</p>
                {invoice.status && (
                  <span
                    className={`inline-block mt-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_BADGE[invoice.status.toLowerCase()] ?? "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {invoice.status}
                  </span>
                )}
              </div>
            </div>

            {/* Billed To & Invoice Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <div className="bg-[#F8FAFC] rounded-xl p-3.5 text-[12px]">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  BILLED TO
                </p>
                <p className="font-medium text-slate-600">{orDash(invoice.billedToCompany)}</p>
                {invoice.billedToAddress && <p className="text-slate-400 mt-0.5">{invoice.billedToAddress}</p>}
                {invoice.billedToEmail && <p className="text-slate-400 mt-0.5">{invoice.billedToEmail}</p>}
              </div>

              <div className="bg-[#F8FAFC] rounded-xl p-3.5 text-[12px]">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  INVOICE DETAILS
                </p>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Issue date</span>
                    <span className="text-slate-500">{invoice.issueDateFormatted || formatDate(invoice.issueDate)}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Due date</span>
                    <span className="text-slate-500">{invoice.dueDateFormatted || formatDate(invoice.dueDate)}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Plan</span>
                    <span className="text-slate-500">
                      {orDash(invoice.planName)}
                      {invoice.billingCycle ? ` · ${invoice.billingCycle}` : ""}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="rounded-xl border border-slate-100 overflow-hidden mb-4">
              <table className="w-full text-[12px]">
                <thead className="bg-[#F8FAFC] border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-3.5 text-left font-semibold text-slate-600">Description</th>
                    <th className="py-2.5 px-3 text-left font-semibold text-slate-600">Qty</th>
                    <th className="py-2.5 px-3 text-left font-semibold text-slate-600">Unit price</th>
                    <th className="py-2.5 px-3.5 text-right font-semibold text-slate-600">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-500">
                  {(invoice.lineItems ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 px-3.5 text-center text-slate-400">
                        No line items
                      </td>
                    </tr>
                  ) : (
                    invoice.lineItems!.map((li, i) => (
                      <tr key={i}>
                        <td className="py-3 px-3.5">{orDash(li.description)}</td>
                        <td className="py-3 px-3">{li.quantity ?? 1}</td>
                        <td className="py-3 px-3">{money(li.unitPrice, li.unitPriceFormatted)}</td>
                        <td className="py-3 px-3.5 text-right">{money(li.total, li.totalFormatted)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end mb-5">
              <div className="w-52 space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span>{money(invoice.subtotal, invoice.subtotalFormatted)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Tax ({invoice.vatRatePercent ?? 0}%)</span>
                  <span>{money(invoice.taxAmount, invoice.taxAmountFormatted)}</span>
                </div>
                <div className="flex items-center justify-between font-bold text-slate-700 pt-1">
                  <span>Total</span>
                  <span>{money(invoice.total, invoice.totalFormatted)}</span>
                </div>
              </div>
            </div>

            {banner}
          </>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          {!isLoading && invoice && actions}
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 text-slate-700 px-6 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
