import { useState } from "react";
import { Check, MoreVertical, Search } from "lucide-react";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import type { PortalOwnerCompanyUserListItemDto } from "@/services/portal-owner";
import {
  useCompanyUsers,
  useResetCompanyUserPassword,
  useSetCompanyUserStatus,
} from "@/hooks/portal-owner/useCompanies";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatRelative, initialsOf, orDash } from "@/lib/format";
import { DisableAccountModal } from "../users/DisableAccountModal";
import { ResetPasswordModal } from "../users/ResetPasswordModal";
import type { PlatformUser } from "../users/types";
import { ErrorBlock, LoadingBlock, Pagination } from "../shared/QueryState";
import { errorMessage } from "@/lib/errors";

interface UsersTabProps {
  companyId: string;
  onViewActivity: (user: { id: string; name: string }) => void;
  onToast: (message: string, tone?: "success" | "error") => void;
}

const PAGE_SIZE = 10;

const isActive = (u: PortalOwnerCompanyUserListItemDto) => u.isActive ?? u.status?.toLowerCase() === "active";

/** The shared Users modals take a PlatformUser; only name and email are shown. */
function asPlatformUser(u: PortalOwnerCompanyUserListItemDto): PlatformUser {
  return {
    id: u.userId ?? "",
    name: u.fullName ?? u.email ?? "this user",
    username: u.username ?? "",
    email: u.email ?? "",
    phone: "",
    role: "Viewer",
    company: "",
    status: isActive(u) ? "Active" : "Disabled",
    lastLogin: "",
    avatar: "",
  };
}

export function UsersTab({ companyId, onViewActivity, onToast }: UsersTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const search = useDebouncedValue(searchQuery.trim());
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [disablingUser, setDisablingUser] = useState<PortalOwnerCompanyUserListItemDto | null>(null);
  const [resetUser, setResetUser] = useState<PortalOwnerCompanyUserListItemDto | null>(null);

  const query = useCompanyUsers(companyId, { search: search || undefined, page: currentPage, pageSize: PAGE_SIZE });
  const setStatus = useSetCompanyUserStatus(companyId);
  const resetPassword = useResetCompanyUserPassword(companyId);

  const users = query.data?.data ?? [];
  const allVisibleSelected = users.length > 0 && users.every((u) => selectedIds.includes(u.userId ?? ""));

  const toggleSelectAll = () => {
    const visible = users.map((u) => u.userId ?? "");
    setSelectedIds((prev) =>
      allVisibleSelected ? prev.filter((id) => !visible.includes(id)) : [...new Set([...prev, ...visible])],
    );
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const changeStatus = (user: PortalOwnerCompanyUserListItemDto, active: boolean) => {
    if (!user.userId) return;
    setStatus.mutate(
      { userId: user.userId, isActive: active },
      {
        onSuccess: () => {
          setDisablingUser(null);
          onToast(`${user.fullName ?? "User"} has been ${active ? "enabled" : "disabled"}`);
        },
        onError: (err) => onToast(errorMessage(err, "Couldn't update the account"), "error"),
      },
    );
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100/80 ">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F4F6F9] text-[13px] text-[#2E3A59] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#37AADF]/30"
          />
        </div>
      </div>

      {query.isLoading ? (
        <LoadingBlock label="Loading users…" />
      ) : query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          <div className={`overflow-x-auto transition-opacity ${query.isPlaceholderData ? "opacity-60" : ""}`}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[12px] font-semibold text-[#2E3A59]">
                  <th className="py-3.5 pl-3 pr-2 w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      aria-label="Select all users"
                      className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                        allVisibleSelected ? "bg-[#37AADF] border-[#37AADF] text-white" : "border-slate-300 bg-white"
                      }`}
                    >
                      {allVisibleSelected && <Check className="w-3 h-3" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-3">Name</th>
                  <th className="py-3.5 px-3">Email</th>
                  <th className="py-3.5 px-3">Role</th>
                  <th className="py-3.5 px-3">Username</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Last login</th>
                  <th className="py-3.5 pl-2 pr-3 w-12 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px] text-[#2E3A59]">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400 font-medium">
                      {search ? "No users match your search." : "This company has no users yet."}
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const id = user.userId ?? "";
                    const isSelected = selectedIds.includes(id);
                    const active = isActive(user);
                    return (
                      <tr key={id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-3 pr-2">
                          <button
                            type="button"
                            onClick={() => toggleSelectOne(id)}
                            aria-label={`Select ${user.fullName}`}
                            className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                              isSelected ? "bg-[#37AADF] border-[#37AADF] text-white" : "border-slate-300 bg-white"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#37AADF] to-[#16A34A] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {user.initials || initialsOf(user.fullName)}
                            </span>
                            <span className="font-medium">{orDash(user.fullName)}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">{orDash(user.email)}</td>
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">{orDash(user.role)}</td>
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">{orDash(user.username)}</td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-slate-600">
                            <span className={`w-2 h-2 rounded-full ${active ? "bg-[#22C55E]" : "bg-slate-400"}`} />
                            {user.status ?? (active ? "Active" : "Disabled")}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {formatRelative(user.lastLoginAt)}
                        </td>
                        <td className="py-3.5 pl-2 pr-3 text-right">
                          <Dropdown
                            align="right"
                            trigger={
                              <span className="w-8 h-8 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 inline-flex items-center justify-center text-slate-500 transition-colors">
                                <MoreVertical className="w-4 h-4" />
                              </span>
                            }
                          >
                            <DropdownItem onClick={() => onViewActivity({ id, name: user.fullName ?? "User" })}>
                              View activity
                            </DropdownItem>
                            {active ? (
                              <DropdownItem onClick={() => setDisablingUser(user)}>Disable account</DropdownItem>
                            ) : (
                              <DropdownItem onClick={() => changeStatus(user, true)}>Enable account</DropdownItem>
                            )}
                            <DropdownItem onClick={() => setResetUser(user)}>Reset password</DropdownItem>
                          </Dropdown>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={query.data?.pageNumber ?? currentPage}
            pageSize={query.data?.pageSize ?? PAGE_SIZE}
            totalRecords={query.data?.totalRecords ?? 0}
            totalPages={query.data?.totalPages ?? 1}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <DisableAccountModal
        isOpen={Boolean(disablingUser)}
        onClose={() => setDisablingUser(null)}
        user={disablingUser ? asPlatformUser(disablingUser) : null}
        onConfirm={() => disablingUser && changeStatus(disablingUser, false)}
      />

      <ResetPasswordModal
        key={resetUser?.userId ?? "none"}
        isOpen={Boolean(resetUser)}
        onClose={() => setResetUser(null)}
        user={resetUser ? { email: resetUser.email ?? "this user" } : null}
        onConfirm={() => resetPassword.mutateAsync(resetUser?.userId ?? "")}
      />
    </div>
  );
}
