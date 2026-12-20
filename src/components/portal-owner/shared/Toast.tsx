import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ToastState } from "@/hooks/useToast";

/** Page-level toast; pair with useToast() from @/hooks/useToast. */
export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-lg max-w-md"
    >
      {toast.tone === "success" ? (
        <CheckCircle2 size={15} className="text-[#22C55E] shrink-0" />
      ) : (
        <AlertTriangle size={15} className="text-[#F59E0B] shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
