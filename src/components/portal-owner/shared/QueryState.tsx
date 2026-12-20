import { AlertTriangle, Loader2, RotateCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/services/api/client";
import { errorMessage } from "@/lib/errors";

/** Centered spinner for a card or tab body. */
export function LoadingBlock({ label = "Loading…", className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-12 text-[13px] text-slate-400 ${className}`}>
      <Loader2 className="w-4 h-4 animate-spin" />
      <span>{label}</span>
    </div>
  );
}

/**
 * Error panel with a retry button. In a mock (role-picker) session it explains
 * that the data needs a real sign-in, since every call will 401.
 */
export function ErrorBlock({
  error,
  onRetry,
  className = "",
}: {
  error: unknown;
  onRetry?: () => void;
  className?: string;
}) {
  const { isApiSession } = useAuth();
  const unauthorized = error instanceof ApiError && error.statusCode === 401;

  const message = !isApiSession
    ? "You're signed in with a demo account. Sign in with a real portal owner account to load this data."
    : unauthorized
      ? "Your session has expired. Please sign in again."
      : errorMessage(error, "Couldn't load this data.");

  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-12 text-center ${className}`}>
      <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center">
        <AlertTriangle className="w-4 h-4" />
      </div>
      <p className="text-[13px] text-slate-500 max-w-sm">{message}</p>
      {onRetry && isApiSession && !unauthorized && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 px-4 py-1.5 text-[12px] font-semibold text-slate-700 cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

/** Card shown where the backend returns a placeholder section (feature not built yet). */
export function PlaceholderNotice({ title, note }: { title: string; note?: string | null }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100/80">
      <div className="bg-[#F8FAFC] rounded-xl py-12 px-6 flex flex-col items-center text-center">
        <p className="text-[13px] font-semibold text-[#2E3A59]">{title}</p>
        <p className="text-[12px] text-slate-400 mt-1 max-w-md">
          {note || "This section isn't available from the API yet."}
        </p>
      </div>
    </div>
  );
}

/** Server-side pagination footer, matching the existing table footers. */
export function Pagination({
  page,
  pageSize,
  totalRecords,
  totalPages,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, totalPages);
  const start = totalRecords === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalRecords);

  // Show a window of up to 5 page buttons around the current page.
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const windowPages = Array.from({ length: Math.min(5, pages) }, (_, i) => first + i);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 mt-2 border-t border-slate-100/80 text-[12.5px]">
      <p className="font-semibold text-slate-600">
        Showing {start} to {end} of {totalRecords} entries
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3.5 py-1.5 rounded-lg bg-[#F4F6F9] text-slate-600 font-semibold text-[12px] hover:bg-slate-200/70 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          Previous
        </button>
        {windowPages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`h-8 w-8 rounded-lg font-bold text-[12px] transition-colors cursor-pointer ${
              p === page ? "bg-[#37AADF] text-white" : "bg-[#F4F6F9] text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="px-3.5 py-1.5 rounded-lg bg-[#F4F6F9] text-slate-600 font-semibold text-[12px] hover:bg-slate-200/70 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
