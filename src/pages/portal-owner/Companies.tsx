import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { Modal } from "@/components/ui/Modal";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { Search, Download, Upload, Plus, Copy, MoreVertical, Loader2 } from "lucide-react";
import {
  STATUS_DOT,
  canReinstate,
  createRequestFromForm,
  formFromCompany,
  updateRequestFromForm,
  type CompanyFormData,
  type CompanyRef,
  type CompanyStatus,
} from "@/components/portal-owner/companies/types";
import { AddCompanyModal } from "@/components/portal-owner/companies/AddCompanyModal";
import { CompanyCreatedModal } from "@/components/portal-owner/companies/CompanyCreatedModal";
import { CompanyInvoiceModal } from "@/components/portal-owner/companies/CompanyInvoiceModal";
import { SuspendCompanyModal } from "@/components/portal-owner/companies/SuspendCompanyModal";
import { ErrorBlock, LoadingBlock, Pagination } from "@/components/portal-owner/shared/QueryState";
import { errorMessage } from "@/lib/errors";
import { Toast } from "@/components/portal-owner/shared/Toast";
import { useToast } from "@/hooks/useToast";
import {
  useCompanies,
  useCompany,
  useCreateCompany,
  useImportCompanies,
  useReactivateCompany,
  useResetCompanyAdminPassword,
  useSuspendCompany,
  useUpdateCompany,
} from "@/hooks/portal-owner/useCompanies";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { portalOwnerService } from "@/services/portal-owner";
import type {
  PortalOwnerCompanyCreatedResponseDto,
  PortalOwnerCompanyListItemDto,
  PortalOwnerCompanyStatusCountsDto,
  SuspensionReason,
} from "@/services/portal-owner";
import { formatDate, formatRelative, orDash } from "@/lib/format";

type StatusTab = "All" | CompanyStatus;

const STATUS_TABS: StatusTab[] = ["All", "Active", "Trial", "Suspended", "Expired", "Inactive"];

const TAB_COUNT_KEY: Record<StatusTab, keyof PortalOwnerCompanyStatusCountsDto> = {
  All: "all",
  Active: "active",
  Trial: "trial",
  Suspended: "suspended",
  Expired: "expired",
  Inactive: "inactive",
};

const PAGE_SIZE = 8;

const refOf = (c: PortalOwnerCompanyListItemDto): CompanyRef => ({
  id: c.companyId ?? "",
  name: c.companyName ?? "this company",
});

export default function Companies() {
  const navigate = useNavigate();
  const { toast, showToast } = useToast();

  const [activeTab, setActiveTab] = useState<StatusTab>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const search = useDebouncedValue(searchQuery.trim());
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [createdCompany, setCreatedCompany] = useState<PortalOwnerCompanyCreatedResponseDto | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<{ companyId: string; invoiceId?: string } | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<CompanyRef | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const listParams = {
    status: activeTab === "All" ? undefined : activeTab,
    search: search || undefined,
    page: currentPage,
    pageSize: PAGE_SIZE,
  };
  const companiesQuery = useCompanies(listParams);
  const list = companiesQuery.data;
  const companies = list?.items ?? [];

  const editingQuery = useCompany(editingId ?? undefined);
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const suspendCompany = useSuspendCompany();
  const reactivateCompany = useReactivateCompany();
  const resetPassword = useResetCompanyAdminPassword();
  const importCompanies = useImportCompanies();

  const allSelected = companies.length > 0 && companies.every((c) => selectedIds.includes(c.companyId ?? ""));

  const toggleAll = () => {
    const ids = companies.map((c) => c.companyId ?? "");
    setSelectedIds((prev) => (allSelected ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])]));
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleCopyId = (code: string) => {
    navigator.clipboard?.writeText(code);
    showToast(`Copied ID ${code} to clipboard`);
  };

  const closeAddEdit = () => {
    setIsAddOpen(false);
    setEditingId(null);
    createCompany.reset();
    updateCompany.reset();
  };

  const handleAddOrEditSubmit = (form: CompanyFormData) => {
    if (editingId) {
      updateCompany.mutate(
        { companyId: editingId, body: updateRequestFromForm(form) },
        {
          onSuccess: (c) => {
            closeAddEdit();
            showToast(`Updated ${c.companyName ?? form.name}`);
          },
        },
      );
      return;
    }
    createCompany.mutate(createRequestFromForm(form), {
      onSuccess: (created) => {
        closeAddEdit();
        setCreatedCompany(created);
      },
    });
  };

  const handleConfirmSuspend = (companyId: string, reason: SuspensionReason, notes: string) => {
    suspendCompany.mutate(
      { companyId, body: { reason, notes: notes || null } },
      {
        onSuccess: (c) => {
          setSuspendTarget(null);
          showToast(`${c.companyName ?? "Company"} has been suspended`);
        },
        onError: (err) => showToast(errorMessage(err, "Couldn't suspend the company"), "error"),
      },
    );
  };

  const handleReinstate = (company: PortalOwnerCompanyListItemDto) => {
    if (!company.companyId) return;
    reactivateCompany.mutate(company.companyId, {
      onSuccess: () => showToast(`${company.companyName} has been reinstated`),
      onError: (err) => showToast(errorMessage(err, "Couldn't reinstate the company"), "error"),
    });
  };

  const handleResetPassword = (company: PortalOwnerCompanyListItemDto) => {
    if (!company.companyId) return;
    resetPassword.mutate(company.companyId, {
      onSuccess: (msg) =>
        showToast(typeof msg === "string" && msg ? msg : `Password reset link sent to the ${company.companyName} admin`),
      onError: (err) => showToast(errorMessage(err, "Couldn't send the reset link"), "error"),
    });
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      await portalOwnerService.companies.export({ status: listParams.status, search: listParams.search });
      showToast("Exported companies.csv");
    } catch (err) {
      showToast(errorMessage(err, "Export failed"), "error");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    importCompanies.mutate(file, {
      onSuccess: (r) => {
        const failed = r.failedCount ?? 0;
        const firstError = r.rowErrors?.[0];
        showToast(
          failed === 0
            ? `Imported ${r.succeededCount ?? 0} ${r.succeededCount === 1 ? "company" : "companies"}`
            : `Imported ${r.succeededCount ?? 0} of ${r.totalRows ?? 0}. ${failed} failed${
                firstError ? ` (row ${firstError.rowNumber}: ${firstError.error})` : ""
              }`,
          failed === 0 ? "success" : "error",
        );
      },
      onError: (err) => showToast(errorMessage(err, "Import failed"), "error"),
    });
  };

  const handleDownloadSample = async () => {
    try {
      await portalOwnerService.companies.downloadImportSample();
    } catch (err) {
      showToast(errorMessage(err, "Couldn't download the sample CSV"), "error");
    }
  };

  const submitError = createCompany.error ?? updateCompany.error;
  const isEditLoading = Boolean(editingId) && editingQuery.isLoading;

  return (
    <div className="animate-fade-in duration-300 space-y-5 pb-8">
      <Breadcrumb pageTitle="COMPANIES" subtext="Manage all customer workspaces" activePage="Companies" />

      <Toast toast={toast} />

      {/* Main White Card */}
      <div className="bg-white rounded-2xl p-6  border border-slate-100/80">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-100 pb-0 mb-5 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab;
            const count = list?.statusCounts?.[TAB_COUNT_KEY[tab]];
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  setCurrentPage(1);
                }}
                className={`px-5 py-2.5 text-[13px] font-semibold rounded-t-xl transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#F4F7FA] text-[#37AADF] border border-b-0 border-slate-100"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                {tab}
                {count !== undefined && (
                  <span className={`ml-1.5 text-[11px] ${isActive ? "text-[#37AADF]/70" : "text-slate-300"}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Toolbar: Search + Action Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search companies..."
              className="w-full h-10 rounded-full bg-[#F8FAFC] border border-slate-100 pl-10 pr-4 text-[13px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#37AADF] focus:ring-2 focus:ring-[#37AADF]/15 transition-all"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportFile} className="hidden" />
            <Dropdown
              align="right"
              menuClassName="w-48 shadow-lg border border-slate-100"
              trigger={
                <span className="inline-flex items-center gap-2 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 px-4 py-2 text-[13px] font-semibold text-slate-700 transition-colors cursor-pointer">
                  {importCompanies.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>Import</span>
                </span>
              }
            >
              <DropdownItem onClick={() => fileInputRef.current?.click()}>Upload CSV…</DropdownItem>
              <DropdownItem onClick={handleDownloadSample}>Download sample CSV</DropdownItem>
            </Dropdown>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={isExporting}
              className="inline-flex items-center gap-2 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 disabled:opacity-60 px-4 py-2 text-[13px] font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setIsAddOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#37AADF] hover:bg-[#2F99CA] px-5 py-2 text-[13px] font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <span className="h-4 w-4 rounded-full bg-white/20 flex items-center justify-center">
                <Plus size={12} strokeWidth={2.5} />
              </span>
              <span>Add company</span>
            </button>
          </div>
        </div>

        {/* Companies Table */}
        {companiesQuery.isLoading ? (
          <LoadingBlock label="Loading companies…" />
        ) : companiesQuery.isError ? (
          <ErrorBlock error={companiesQuery.error} onRetry={() => companiesQuery.refetch()} />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${companiesQuery.isPlaceholderData ? "opacity-60" : ""}`}>
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="py-3.5 pr-4 w-10 text-left">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        aria-label="Select all companies"
                        className="h-4 w-4 rounded border-slate-200 accent-[#37AADF] cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Company</th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Workspace</th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Plan</th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Users</th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Status</th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Last Login</th>
                    <th className="py-3.5 pr-4 text-left font-semibold text-slate-700">Registered</th>
                    <th className="py-3.5 w-12 text-right" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80">
                  {companies.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-400 font-medium">
                        {search || activeTab !== "All"
                          ? "No companies found matching your filters."
                          : "No companies yet. Add your first company to get started."}
                      </td>
                    </tr>
                  ) : (
                    companies.map((company) => {
                      const id = company.companyId ?? "";
                      return (
                        <tr key={id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-4 pr-4">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(id)}
                              onChange={() => toggleRow(id)}
                              aria-label={`Select ${company.companyName}`}
                              className="h-4 w-4 rounded border-slate-200 accent-[#37AADF] cursor-pointer"
                            />
                          </td>
                          <td className="py-4 pr-4">
                            <button
                              type="button"
                              onClick={() => navigate(`/portal-owner/companies/${id}`)}
                              className="font-semibold text-slate-700 hover:text-[#37AADF] text-left cursor-pointer"
                            >
                              {orDash(company.companyName)}
                            </button>
                            {company.companyCode && (
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                                <span>ID: {company.companyCode}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyId(company.companyCode!)}
                                  className="text-[#37AADF] hover:opacity-80 cursor-pointer"
                                  title="Copy Company ID"
                                >
                                  <Copy size={11} />
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-4 pr-4 text-slate-600">{orDash(company.workspaceSlug)}</td>
                          <td className="py-4 pr-4 text-slate-600">{orDash(company.planName ?? company.planType)}</td>
                          <td className="py-4 pr-4 text-slate-600">{company.userCount ?? 0}</td>
                          <td className="py-4 pr-4">
                            {company.status && (
                              <div className="inline-flex items-center gap-2">
                                <span className={`h-2 w-2 rounded-full ${STATUS_DOT[company.status]}`} />
                                <span className="text-slate-600 font-medium">{company.status}</span>
                              </div>
                            )}
                          </td>
                          <td className="py-4 pr-4 text-slate-500">{formatRelative(company.lastLoginAt)}</td>
                          <td className="py-4 pr-4 text-slate-500">{formatDate(company.registeredAt)}</td>
                          <td className="py-4 text-right">
                            <Dropdown
                              align="right"
                              menuClassName="w-44 shadow-lg border border-slate-100"
                              trigger={
                                <button
                                  type="button"
                                  className="h-8 w-8 rounded-full bg-[#F4F6F9] hover:bg-slate-200/70 flex items-center justify-center text-slate-500 transition-colors cursor-pointer ml-auto"
                                  aria-label={`Actions for ${company.companyName}`}
                                >
                                  <MoreVertical size={15} />
                                </button>
                              }
                            >
                              <DropdownItem
                                onClick={() => {
                                  updateCompany.reset();
                                  setEditingId(id);
                                  setIsAddOpen(true);
                                }}
                              >
                                Edit
                              </DropdownItem>
                              <DropdownItem onClick={() => navigate(`/portal-owner/companies/${id}`)}>
                                View details
                              </DropdownItem>
                              {canReinstate(company.status) ? (
                                <DropdownItem onClick={() => handleReinstate(company)}>Reinstate</DropdownItem>
                              ) : (
                                <DropdownItem onClick={() => setSuspendTarget(refOf(company))}>Suspend</DropdownItem>
                              )}
                              <DropdownItem onClick={() => setInvoiceTarget({ companyId: id })}>
                                View invoice
                              </DropdownItem>
                              <DropdownItem onClick={() => handleResetPassword(company)}>Reset password</DropdownItem>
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
              page={list?.pageNumber ?? currentPage}
              pageSize={list?.pageSize ?? PAGE_SIZE}
              totalRecords={list?.totalRecords ?? 0}
              totalPages={list?.totalPages ?? 1}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

      {/* Modals */}
      {isAddOpen && (
        isEditLoading ? (
          <AddCompanyLoading onClose={closeAddEdit} />
        ) : editingId && editingQuery.isError ? (
          <AddCompanyLoading onClose={closeAddEdit} error={editingQuery.error} onRetry={() => editingQuery.refetch()} />
        ) : (
          <AddCompanyModal
            key={editingId ?? "new"}
            isOpen
            onClose={closeAddEdit}
            onSubmit={handleAddOrEditSubmit}
            initialValues={editingId && editingQuery.data ? formFromCompany(editingQuery.data) : null}
            isSubmitting={createCompany.isPending || updateCompany.isPending}
            submitError={submitError ? errorMessage(submitError, "Couldn't save the company") : null}
          />
        )
      )}

      <CompanyCreatedModal
        isOpen={Boolean(createdCompany)}
        onClose={() => setCreatedCompany(null)}
        company={createdCompany}
        onSendInvoice={() => {
          const target = createdCompany;
          setCreatedCompany(null);
          if (target?.companyGuid) {
            setInvoiceTarget({ companyId: target.companyGuid, invoiceId: target.invoiceId });
          }
        }}
      />

      <CompanyInvoiceModal
        isOpen={Boolean(invoiceTarget)}
        onClose={() => setInvoiceTarget(null)}
        companyId={invoiceTarget?.companyId ?? null}
        invoiceId={invoiceTarget?.invoiceId}
      />

      <SuspendCompanyModal
        key={suspendTarget?.id ?? "none"}
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        company={suspendTarget}
        onConfirm={handleConfirmSuspend}
        isSubmitting={suspendCompany.isPending}
      />
    </div>
  );
}

/** Stand-in for the edit modal while the company's full details load. */
function AddCompanyLoading({
  onClose,
  error,
  onRetry,
}: {
  onClose: () => void;
  error?: unknown;
  onRetry?: () => void;
}) {
  return (
    <Modal isOpen onClose={onClose} width="xl">
      {error ? <ErrorBlock error={error} onRetry={onRetry} /> : <LoadingBlock label="Loading company…" />}
    </Modal>
  );
}
