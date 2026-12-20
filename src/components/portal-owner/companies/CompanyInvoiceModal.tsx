import { Check, Loader2 } from "lucide-react";
import { InvoiceDetailsModal } from "../shared/InvoiceDetailsModal";
import { errorMessage } from "@/lib/errors";
import { useCompanyInvoice, useSendCompanyInvoice } from "@/hooks/portal-owner/useCompanies";

interface CompanyInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId: string | null;
  /** A specific invoice; omit for the company's latest invoice. */
  invoiceId?: string | null;
}

/** Preview a company invoice and email it to the company ("Send invoice"). */
export function CompanyInvoiceModal({ isOpen, onClose, companyId, invoiceId }: CompanyInvoiceModalProps) {
  const query = useCompanyInvoice(companyId ?? undefined, invoiceId, isOpen);
  const send = useSendCompanyInvoice();
  const invoice = query.data;

  const handleClose = () => {
    send.reset();
    onClose();
  };

  const handleSend = () => {
    if (!companyId || !invoice) return;
    send.mutate(
      { companyId, body: { invoiceId: invoice.invoiceId } },
      { onSuccess: () => setTimeout(handleClose, 1200) },
    );
  };

  if (!companyId) return null;

  return (
    <InvoiceDetailsModal
      isOpen={isOpen}
      onClose={handleClose}
      invoice={invoice}
      isLoading={query.isLoading}
      error={query.error}
      onRetry={() => query.refetch()}
      banner={
        send.isSuccess ? (
          <div className="mb-4 rounded-xl bg-[#E8F8EE] px-4 py-2.5 flex items-center gap-2 text-[12px] font-semibold text-[#22C55E]">
            <Check size={15} />
            Invoice sent{invoice?.billedToEmail ? ` to ${invoice.billedToEmail}` : ""}
          </div>
        ) : send.isError ? (
          <div className="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-600">
            {errorMessage(send.error, "Couldn't send the invoice.")}
          </div>
        ) : null
      }
      actions={
        <button
          type="button"
          onClick={handleSend}
          disabled={send.isPending || send.isSuccess}
          className="inline-flex items-center gap-2 rounded-full bg-[#37AADF] hover:bg-[#2F99CA] disabled:opacity-60 text-white px-6 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
        >
          {send.isPending && <Loader2 size={14} className="animate-spin" />}
          Send Invoice
        </button>
      }
    />
  );
}
