import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { authorityAPI, categoryAPI, issueAPI } from "../api/client";
import { Category, Issue, IssueStatus, Priority } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { StatusUpdateModal } from "../components/StatusUpdateModal";
import { PriorityModal } from "../components/PriorityModal";
import { SafeImage } from "../components/SafeImage";
import { useAuth } from "../context/AuthContext";
import { AuthorityLayout } from "../layouts/AuthorityLayout";
import { extractApiError, formatShortId, getCategoryLabel } from "../utils/format";
import {
  Search,
  Filter,
  ArrowUpDown,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  HardHat,
  RefreshCw,
  CheckCircle2,
  Wrench,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
} from "lucide-react";

export const AuthorityIssuesPage: React.FC = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Controls
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "updatedAt" | "priority" | "status">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Action Modals State
  const [statusModalIssue, setStatusModalIssue] = useState<{
    issue: Issue;
    initialStatus?: IssueStatus;
  } | null>(null);

  const [priorityModalIssue, setPriorityModalIssue] = useState<Issue | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadAssignedIssues();
  }, [search, categoryFilter, statusFilter, priorityFilter, dateFrom, dateTo, sortBy, sortOrder, page, limit]);

  const loadCategories = async () => {
    try {
      const res = await categoryAPI.getAll();
      setCategories(res.data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const loadAssignedIssues = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authorityAPI.getAssignedIssues({
        search: search.trim() || undefined,
        category: categoryFilter,
        status: statusFilter,
        priority: priorityFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sort: sortBy,
        order: sortOrder,
        page,
        limit,
      });
      setIssues(res.data);
      if (res.meta) {
        setTotalCount(res.meta.total);
        setTotalPages(res.meta.totalPages);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load assigned issues."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearch("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const handleQuickStartReview = async (issue: Issue) => {
    try {
      await issueAPI.updateStatus(issue.id, {
        status: "UNDER_REVIEW",
        remarks: `Officer ${user?.name || ""} initiated field review and preliminary assessment`,
      });
      loadAssignedIssues();
    } catch (err) {
      setError(extractApiError(err, "Failed to start review"));
    }
  };

  const handleQuickInProgress = async (issue: Issue) => {
    try {
      await issueAPI.updateStatus(issue.id, {
        status: "IN_PROGRESS",
        remarks: `Field repair crew and vehicles actively deployed on site`,
      });
      loadAssignedIssues();
    } catch (err) {
      setError(extractApiError(err, "Failed to mark in progress"));
    }
  };

  const formatDate = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <AuthorityLayout
      title="Issue Queue"
      breadcrumb="Authority Portal / Issue Queue"
      actions={
        <>
          <button
            type="button"
            onClick={loadAssignedIssues}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-[#101A30] text-xs font-semibold text-[#F8FAFC] hover:bg-[#162340] transition-colors cursor-pointer"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin text-[#67E8D6]" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            to="/authority/map"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg btn-brand text-xs font-semibold"
          >
            <MapPin size={13} />
            <span>Map View</span>
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/35 text-[#FCA5A5]">
            <div className="flex items-center gap-3">
              <AlertTriangle size={18} className="text-[#EF4444] shrink-0" />
              <p className="text-xs">{error}</p>
            </div>
            <button
              type="button"
              onClick={loadAssignedIssues}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EF4444] hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
              <span>Retry</span>
            </button>
          </div>
        )}

      {/* Filter & Search Bar */}
      <div className="surface-card rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-2.5 text-[#AAB5C8]" />
            <input
              type="text"
              id="input-authority-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Title, ID, Address..."
              className="w-full pl-10 pr-3.5 py-2 text-xs input-midnight rounded-xl"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              id="select-authority-category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs input-midnight rounded-xl px-3 py-2"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              id="select-authority-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs input-midnight rounded-xl px-3 py-2"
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

          {/* Priority Filter */}
          <div>
            <select
              id="select-authority-priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs input-midnight rounded-xl px-3 py-2"
            >
              <option value="ALL">All Priorities</option>
              <option value="LOW">Low Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="HIGH">High Priority</option>
              <option value="CRITICAL">Critical / Urgent</option>
            </select>
          </div>
        </div>

        {/* Date Range & Sorting Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#AAB5C8] text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1">
              <Calendar size={13} />
              Date Filter:
            </span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="input-midnight rounded-lg px-2.5 py-1"
            />
            <span className="text-[#AAB5C8]">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="input-midnight rounded-lg px-2.5 py-1"
            />

            {(search || categoryFilter !== "ALL" || statusFilter !== "ALL" || priorityFilter !== "ALL" || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#AAB5C8] hover:text-[#F8FAFC] bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[#AAB5C8] text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1">
                <ArrowUpDown size={13} />
                Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="input-midnight rounded-lg px-2.5 py-1"
              >
                <option value="createdAt">Submitted Date</option>
                <option value="updatedAt">Last Updated</option>
                <option value="priority">Priority Level</option>
                <option value="status">Status</option>
              </select>

              <button
                type="button"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="px-2 py-1 rounded-lg bg-[#0B1326] border border-white/10 hover:bg-[#162340] text-[#F8FAFC] transition-colors cursor-pointer"
                title={`Order: ${sortOrder.toUpperCase()}`}
              >
                {sortOrder === "asc" ? "▲" : "▼"}
              </button>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[#AAB5C8] text-[11px]">Show:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="input-midnight rounded-lg px-2 py-1"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Issues Table / Cards */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 bg-[#0B1326] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#F8FAFC]">
            Assigned Work Items ({totalCount})
          </h2>
          <span className="text-xs text-[#AAB5C8] font-mono">
            Page {page} of {totalPages}
          </span>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-[#AAB5C8] text-xs flex flex-col items-center gap-2">
            <RefreshCw size={18} className="animate-spin text-[#67E8D6]" />
            <span>Loading assigned incident reports...</span>
          </div>
        ) : issues.length === 0 ? (
          <div className="py-16 text-center text-[#AAB5C8] text-xs flex flex-col items-center gap-2">
            <HardHat size={32} className="text-[#AAB5C8]/50" />
            <p className="font-semibold text-[#F8FAFC]">No assigned issues match the selected criteria</p>
            <p className="text-[#AAB5C8] text-[11px]">Try adjusting your search query, priority, or status filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {issues.map((issue) => (
              <div
                key={issue.id}
                className="p-5 hover:bg-white/[0.03] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  {issue.imageUrl ? (
                    <SafeImage
                      src={issue.imageUrl}
                      alt={issue.title}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/10"
                      fallbackClassName="w-20 h-20 rounded-xl shrink-0 border border-white/10"
                      fallbackLabel=""
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-[#0B1326] border border-white/10 flex items-center justify-center text-[#AAB5C8] shrink-0">
                      <HardHat size={26} />
                    </div>
                  )}

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-[#AAB5C8]">
                        #{formatShortId(issue.id)}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#8DBDFF] bg-[#579BFF]/15 border border-[#579BFF]/25 px-2 py-0.5 rounded-md">
                        {getCategoryLabel(issue)}
                      </span>
                      <PriorityBadge priority={issue.priority} size="sm" />
                      <StatusBadge status={issue.status} size="sm" />
                    </div>

                    <Link
                      to={`/issues/${issue.id}`}
                      className="text-base font-bold text-[#F8FAFC] hover:text-[#8DBDFF] transition-colors block line-clamp-1"
                    >
                      {issue.title}
                    </Link>

                    <p className="text-xs text-[#AAB5C8] line-clamp-1">
                      {issue.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#AAB5C8] pt-0.5">
                      <span className="flex items-center gap-1">
                        <MapPin size={13} className="text-[#67E8D6] shrink-0" />
                        <span className="truncate max-w-xs">{issue.address}</span>
                      </span>
                      {issue.citizen?.name && (
                        <span>
                          Citizen: <strong className="font-semibold text-[#F8FAFC]">{issue.citizen.name}</strong>
                        </span>
                      )}
                      <span>
                        Assignee:{" "}
                        <strong className="font-semibold text-[#F8FAFC]">
                          {issue.assignedAuthority?.name || "Unassigned"}
                        </strong>
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Clock size={12} className="text-[#AAB5C8]" />
                        <span>{formatDate(issue.createdAt)}</span>
                      </span>
                    </div>

                    {/* Resolution proof indicator if already resolved */}
                    {issue.status === "RESOLVED" && issue.resolutionRemarks && (
                      <div className="mt-2 p-2 bg-[#22C55E]/10 rounded-xl border border-[#22C55E]/30 text-[11px] text-[#86EFAC] flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-[#22C55E] shrink-0" />
                        <span className="font-medium">Resolved: {issue.resolutionRemarks}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Interactive Authority Actions */}
                <div className="flex flex-wrap items-center gap-2 self-end lg:self-center shrink-0">
                  {/* Start Review only from SUBMITTED */}
                  {issue.status === "SUBMITTED" && (
                    <button
                      type="button"
                      onClick={() => handleQuickStartReview(issue)}
                      className="px-3 py-1.5 rounded-xl bg-[#6655F5]/18 text-[#B8B0FF] hover:bg-[#6655F5]/28 text-xs font-semibold border border-[#6655F5]/40 transition-colors cursor-pointer"
                    >
                      Start Review
                    </button>
                  )}

                  {/* Start Repair allowed strictly from ASSIGNED (or Admin override) */}
                  {(issue.status === "ASSIGNED" ||
                    (user?.role === "ADMIN" &&
                      issue.status !== "IN_PROGRESS" &&
                      issue.status !== "RESOLVED" &&
                      issue.status !== "REJECTED")) && (
                    <button
                      type="button"
                      onClick={() => handleQuickInProgress(issue)}
                      className="px-3 py-1.5 rounded-xl bg-[#F97316]/15 text-[#FDBA74] hover:bg-[#F97316]/25 text-xs font-semibold border border-[#F97316]/35 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Wrench size={12} />
                      <span>Start Repair</span>
                    </button>
                  )}

                  {/* Resolve allowed strictly from IN_PROGRESS (or Admin override) */}
                  {(issue.status === "IN_PROGRESS" ||
                    (user?.role === "ADMIN" &&
                      issue.status !== "RESOLVED" &&
                      issue.status !== "REJECTED")) && (
                    <button
                      type="button"
                      onClick={() => setStatusModalIssue({ issue, initialStatus: "RESOLVED" })}
                      className="px-3 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#22C55E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 size={13} />
                      <span>Resolve</span>
                    </button>
                  )}

                  {/* Update Status General Modal */}
                  {issue.status !== "RESOLVED" && issue.status !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => setStatusModalIssue({ issue })}
                      className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#0B1326] hover:bg-[#162340] text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>Status</span>
                    </button>
                  )}

                  {/* Adjust Priority Modal */}
                  <button
                    type="button"
                    onClick={() => setPriorityModalIssue(issue)}
                    className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#0B1326] hover:bg-[#162340] text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
                    title="Change priority level"
                  >
                    <AlertTriangle size={12} className="text-[#FDBA74]" />
                    <span>Priority</span>
                  </button>

                  {/* Reject allowed from UNDER_REVIEW / ASSIGNED (or Admin override) */}
                  {(issue.status === "UNDER_REVIEW" ||
                    issue.status === "ASSIGNED" ||
                    (user?.role === "ADMIN" &&
                      issue.status !== "REJECTED" &&
                      issue.status !== "RESOLVED")) && (
                    <button
                      type="button"
                      onClick={() => setStatusModalIssue({ issue, initialStatus: "REJECTED" })}
                      className="p-2 rounded-xl text-[#FCA5A5] hover:bg-[#EF4444]/15 border border-[#EF4444]/35 transition-colors cursor-pointer"
                      title="Reject report with reason"
                    >
                      <XCircle size={15} />
                    </button>
                  )}

                  {/* Details Link */}
                  <Link
                    to={`/issues/${issue.id}`}
                    className="p-2 rounded-xl text-[#AAB5C8] hover:text-[#8DBDFF] hover:bg-white/10 border border-white/15 transition-colors"
                    title="View Full Incident File & Timeline"
                  >
                    <Eye size={15} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-[#0B1326] border-t border-white/10 flex items-center justify-between text-xs text-[#AAB5C8]">
            <div>
              Showing {Math.min((page - 1) * limit + 1, totalCount)} to {Math.min(page * limit, totalCount)} of {totalCount} items
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-white/10 bg-[#101A30] text-[#F8FAFC] hover:bg-[#162340] disabled:opacity-40 transition-colors cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft size={14} />
                <span>Previous</span>
              </button>
              <span className="px-3 py-1 font-mono font-bold text-[#F8FAFC]">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl border border-white/10 bg-[#101A30] text-[#F8FAFC] hover:bg-[#162340] disabled:opacity-40 transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Status Update Modal with Resolution Proof & Rejection reason */}
      {statusModalIssue && (
        <StatusUpdateModal
          isOpen={!!statusModalIssue}
          onClose={() => setStatusModalIssue(null)}
          issueId={statusModalIssue.issue.id}
          currentStatus={statusModalIssue.issue.status}
          initialStatus={statusModalIssue.initialStatus}
          issueTitle={statusModalIssue.issue.title}
          onSuccess={() => {
            setStatusModalIssue(null);
            loadAssignedIssues();
          }}
        />
      )}

      {/* Priority Modal */}
      {priorityModalIssue && (
        <PriorityModal
          isOpen={!!priorityModalIssue}
          onClose={() => setPriorityModalIssue(null)}
          issueId={priorityModalIssue.id}
          currentPriority={priorityModalIssue.priority}
          issueTitle={priorityModalIssue.title}
          onSuccess={() => {
            setPriorityModalIssue(null);
            loadAssignedIssues();
          }}
        />
      )}
      </div>
    </AuthorityLayout>
  );
};
