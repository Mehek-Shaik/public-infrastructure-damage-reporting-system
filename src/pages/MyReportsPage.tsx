import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CitizenLayout } from "../layouts/CitizenLayout";
import { issueAPI } from "../services/api";
import { Issue, PaginationMeta } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { TableRowSkeleton } from "../components/Skeleton";
import { Modal } from "../components/Modal";
import { ISSUE_CATEGORIES } from "../utils/constants";
import { extractApiError, formatDate, formatShortId, getCategoryLabel } from "../utils/format";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  PlusSquare,
  Search,
  Trash2,
  ArrowRight,
} from "lucide-react";

export const MyReportsPage: React.FC = () => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Confirm delete modal (no window.confirm)
  const [deleteTarget, setDeleteTarget] = useState<Issue | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadReports = async (targetPage = page) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await issueAPI.getMyIssues({
        page: targetPage,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        category: categoryFilter !== "ALL" ? categoryFilter : undefined,
      });
      setIssues(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(extractApiError(err, "Failed to load your submitted reports."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      loadReports(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    loadReports(page);
  }, [page]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    try {
      await issueAPI.delete(deleteTarget.id);
      setDeleteTarget(null);
      loadReports(page);
    } catch (err) {
      setError(extractApiError(err, "Unable to withdraw this report."));
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <CitizenLayout
      title="My Reports"
      breadcrumb="Citizen Portal / My Reports"
      actions={
        <Link
          to="/report-issue"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
        >
          <PlusSquare size={15} />
          <span>Report Issue</span>
        </Link>
      }
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={() => loadReports(page)} />}

        {/* Filter Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              aria-label="Search my reports"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by category, description, or address..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Categories</option>
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Reports Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {!isLoading && issues.length === 0 && !error ? (
            <div className="p-6">
              <EmptyState
                icon={FileText}
                title="No matching reports"
                description={
                  search || statusFilter !== "ALL" || categoryFilter !== "ALL"
                    ? "No reports matched your active filters. Try resetting them."
                    : "You have not submitted any infrastructure damage reports yet."
                }
                action={
                  <Link
                    to="/report-issue"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    <PlusSquare size={14} />
                    <span>Submit First Report</span>
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Report</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {isLoading
                      ? Array.from({ length: 6 }).map((_, i) => (
                          <TableRowSkeleton key={i} cols={6} />
                        ))
                      : issues.map((issue) => (
                          <tr key={issue.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3.5">
                              <Link
                                to={`/issues/${issue.id}`}
                                className="font-semibold text-slate-900 hover:text-blue-700 block max-w-[240px] truncate"
                              >
                                {getCategoryLabel(issue)}
                              </Link>
                              <p className="text-xs text-slate-500 font-mono tabular-nums">
                                {formatShortId(issue.id)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600 max-w-[220px] truncate">
                              {issue.address}
                            </td>
                            <td className="px-4 py-3.5">
                              <PriorityBadge priority={issue.priority} size="sm" />
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={issue.status} size="sm" />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                              {formatDate(issue.createdAt)}
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <Link
                                  to={`/issues/${issue.id}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                >
                                  <span>View</span>
                                  <ArrowRight size={12} />
                                </Link>
                                {issue.status === "SUBMITTED" && (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(issue)}
                                    aria-label={`Withdraw report ${formatShortId(issue.id)}`}
                                    className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                  <span className="font-mono tabular-nums">
                    Page {meta.page} of {meta.totalPages} · {meta.total} total
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={meta.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Withdraw Confirmation Modal */}
      {deleteTarget && (
        <Modal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          title="Withdraw submitted report?"
          subtitle={`${getCategoryLabel(deleteTarget)} · ${formatShortId(deleteTarget.id)}`}
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              This will permanently remove your submitted report and its history. This action can
              only be performed before review begins.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {isDeleting ? "Withdrawing..." : "Withdraw Report"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </CitizenLayout>
  );
};
