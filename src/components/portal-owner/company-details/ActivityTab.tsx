import { useState } from "react";
import { Activity, Copy, Search, X } from "lucide-react";
import { useCompanyActivity } from "@/hooks/portal-owner/useCompanies";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatDateTime, orDash } from "@/lib/format";
import { ErrorBlock, LoadingBlock, Pagination } from "../shared/QueryState";

interface ActivityTabProps {
  companyId: string;
  /** Show one user's activity instead of the whole company's. */
  user?: { id: string; name: string } | null;
  onClearUser?: () => void;
}

const PAGE_SIZE = 15;

export function ActivityTab({ companyId, user, onClearUser }: ActivityTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const search = useDebouncedValue(searchQuery.trim());
  const [page, setPage] = useState(1);

  const query = useCompanyActivity(
    companyId,
    { search: user ? undefined : search || undefined, page, pageSize: PAGE_SIZE },
    user?.id,
  );
  const logs = query.data?.data ?? [];

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100/80 ">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-[#2E3A59]">Activity log</h3>
          {user && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF6FC] px-3 py-1 text-[11px] font-semibold text-[#37AADF]">
              {user.name}
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  onClearUser?.();
                }}
                aria-label="Show all activity"
                className="hover:text-[#2F99CA] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>

        {!user && (
          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search activity..."
              className="w-full h-9 pl-10 pr-4 rounded-full bg-[#F4F6F9] text-[13px] text-[#2E3A59] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#37AADF]/30"
            />
          </div>
        )}
      </div>

      {query.isLoading ? (
        <LoadingBlock label="Loading activity…" />
      ) : query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => query.refetch()} />
      ) : logs.length === 0 ? (
        <p className="py-12 text-center text-[13px] text-slate-400">
          {search && !user ? "No activity matches your search." : "No activity recorded yet."}
        </p>
      ) : (
        <>
          <div className={`divide-y divide-slate-100 transition-opacity ${query.isPlaceholderData ? "opacity-60" : ""}`}>
            {logs.map((item, i) => (
              <div key={item.activityId ?? i} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#EBF6FC] text-[#37AADF] flex items-center justify-center shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#2E3A59] truncate">
                      {orDash(item.userName ?? item.userEmail)} - {orDash(item.action)}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {formatDateTime(item.timestamp)}
                      {item.details ? ` · ${item.details}` : ""}
                    </p>
                  </div>
                </div>

                {item.ipAddress && (
                  <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400 shrink-0">
                    <span>{item.ipAddress}</span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(item.ipAddress!).catch(() => {})}
                      aria-label={`Copy IP ${item.ipAddress}`}
                      className="text-[#37AADF] hover:text-[#2F99CA] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <Pagination
            page={query.data?.pageNumber ?? page}
            pageSize={query.data?.pageSize ?? PAGE_SIZE}
            totalRecords={query.data?.totalRecords ?? 0}
            totalPages={query.data?.totalPages ?? 1}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
