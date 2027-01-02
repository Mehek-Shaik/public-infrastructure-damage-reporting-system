import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { adminAPI, categoryAPI } from "../api/client";
import { Category, Issue } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { AssignModal } from "../components/AssignModal";
import { PriorityModal } from "../components/PriorityModal";
import { SafeImage } from "../components/SafeImage";
import { extractApiError, formatShortId, getCategoryLabel } from "../utils/format";
import {
  Search,
  Filter,
  UserCheck,
  MapPin,
  Calendar,
  ArrowRight,
  HardHat,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  RotateCcw,
  SlidersHorizontal,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

export const AllIssuesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  // Sorting
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modals
  const [assignIssue, setAssignIssue] = useState<Issue | null>(null);
  const [priorityIssue, setPriorityIssue] = useState<Issue | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadIssues();
  }, [searchQuery, statusFilter, categoryFilter, priorityFilter, dateFrom, dateTo, sortBy, sortOrder, page]);

  const loadCategories = async () => {
    try {
      const res = await categoryAPI.getAll(false);
      setCategories(res.data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const loadIssues = async () => {
    setIsLoading(true);
    try {
      const res = await adminAPI.getAllIssues({
        search: searchQuery || undefined,
        status: statusFilter,
        category: categoryFilter,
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
        setTotalPages(res.meta.totalPages);
        setTotalCount(res.meta.total);
      } else {
        setTotalCount(res.data.length);
        setTotalPages(Math.ceil(res.data.length / limit) || 1);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load issues."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setPriorityFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return "N/A";
    try {
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return "N/A";
    try {
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  return (
    <AdminLayout
      title="All Issues"
      breadcrumb="Admin Console / All Issues"
      actions={
        <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#579BFF]/15 border border-[#579BFF]/30 text-[#8DBDFF]">
          {totalCount} reports
        </span>
      }
    >
      <div className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

      {/* Filter Toolbar */}
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-2.5 text-[#AAB5C8]/70" />
            <input
              type="text"
              id="input-search-issues"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by ID, title, address, reporter, or assigned officer..."
              className="input-midnight w-full pl-10 pr-3 py-2 text-xs rounded-xl"
            />
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] bg-white/5 border border-white/15 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reset Filters</span>
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-3 border-t border-white/10">
          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8] mb-1">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-midnight w-full text-xs rounded-xl px-2.5 py-2 font-medium"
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

          {/* Category Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8] mb-1">
              Category
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="input-midnight w-full text-xs rounded-xl px-2.5 py-2 font-medium"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8] mb-1">
              Priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="input-midnight w-full text-xs rounded-xl px-2.5 py-2 font-medium"
            >
              <option value="ALL">All Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8] mb-1">
              Date From
            </label>
            <input
              type="date"
              id="filter-date-from"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="input-midnight w-full text-xs rounded-xl px-2.5 py-2 font-medium"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8] mb-1">
              Date To
            </label>
            <input
              type="date"
              id="filter-date-to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="input-midnight w-full text-xs rounded-xl px-2.5 py-2 font-medium"
            />
          </div>
        </div>
      </div>

      {/* Issues Table */}
      <div className="surface-card overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-[#AAB5C8] text-xs">Loading damage reports...</div>
        ) : issues.length === 0 ? (
          <div className="py-16 text-center text-[#AAB5C8] text-xs space-y-2">
            <p className="font-bold text-[#F8FAFC]">No damage reports found.</p>
            <p className="text-[11px] text-[#AAB5C8]/80">Try adjusting your filters or search keywords.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-[#0B1326] text-[11px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#F8FAFC] transition-colors"
                    onClick={() => toggleSort("id")}
                  >
                    <div className="flex items-center gap-1">
                      <span>ID</span>
                      <ArrowUpDown size={12} />
                    </div>
                  </th>
                  <th className="py-3.5 px-4">Title & Description</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#F8FAFC] transition-colors"
                    onClick={() => toggleSort("status")}
                  >
                    <div className="flex items-center gap-1">
                      <span>Status</span>
                      <ArrowUpDown size={12} />
                    </div>
                  </th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#F8FAFC] transition-colors"
                    onClick={() => toggleSort("priority")}
                  >
                    <div className="flex items-center gap-1">
                      <span>Priority</span>
                      <ArrowUpDown size={12} />
                    </div>
                  </th>
                  <th className="py-3.5 px-4">Assigned Authority</th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#F8FAFC] transition-colors"
                    onClick={() => toggleSort("createdAt")}
                  >
                    <div className="flex items-center gap-1">
                      <span>Submitted</span>
                      <ArrowUpDown size={12} />
                    </div>
                  </th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#F8FAFC] transition-colors"
                    onClick={() => toggleSort("updatedAt")}
                  >
                    <div className="flex items-center gap-1">
                      <span>Last Updated</span>
                      <ArrowUpDown size={12} />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {issues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-white/[0.03] transition-colors">
                    {/* ID */}
                    <td className="py-3.5 px-4 font-mono font-bold text-[#AAB5C8] whitespace-nowrap">
                      #{formatShortId(issue.id)}
                    </td>

                    {/* Title */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="flex items-center gap-2.5">
                        {issue.imageUrl && (
                          <SafeImage
                            src={issue.imageUrl}
                            alt=""
                            className="w-9 h-9 rounded-lg object-cover shrink-0 border border-white/10"
                            fallbackClassName="w-9 h-9 rounded-lg shrink-0 border border-white/10"
                            fallbackLabel=""
                          />
                        )}
                        <div className="min-w-0">
                          <Link
                            to={`/issues/${issue.id}`}
                            className="font-bold text-[#F8FAFC] hover:text-[#67E8D6] truncate block transition-colors"
                          >
                            {issue.title}
                          </Link>
                          <span className="text-[11px] text-[#AAB5C8]/80 line-clamp-1">
                            {issue.description}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-[#F8FAFC] bg-white/10 border border-white/10 px-2 py-0.5 rounded text-[11px]">
                        {getCategoryLabel(issue)}
                      </span>
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4 max-w-xs truncate text-[#AAB5C8]">
                      <span title={issue.address}>{issue.address}</span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={issue.status} size="sm" />
                    </td>

                    {/* Priority */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} size="sm" />
                    </td>

                    {/* Assigned Authority */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {issue.assignedAuthority ? (
                        <span className="font-semibold text-[#67E8D6] flex items-center gap-1.5">
                          <HardHat size={13} className="text-[#18C9B0]" />
                          <span>{issue.assignedAuthority.name}</span>
                        </span>
                      ) : (
                        <span className="text-[#FDBA74] font-semibold bg-[#F97316]/15 border border-[#F97316]/30 px-2 py-0.5 rounded text-[11px]">
                          Unassigned
                        </span>
                      )}
                    </td>

                    {/* Submitted Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-[#AAB5C8]">
                      {formatDate(issue.createdAt)}
                    </td>

                    {/* Last Updated Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-[#AAB5C8]/80">
                      {formatDateTime(issue.updatedAt)}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setAssignIssue(issue)}
                        className="px-2 py-1 text-[11px] font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-[#F8FAFC] rounded-lg transition-colors cursor-pointer"
                        title="Assign / Reassign"
                      >
                        Assign
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriorityIssue(issue)}
                        className="px-2 py-1 text-[11px] font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-[#F8FAFC] rounded-lg transition-colors cursor-pointer"
                        title="Change Priority"
                      >
                        Priority
                      </button>
                      <Link
                        to={`/issues/${issue.id}`}
                        className="px-2 py-1 text-[11px] font-semibold bg-[#6655F5]/20 border border-[#6655F5]/35 hover:bg-[#6655F5]/30 text-[#C4BDFF] rounded-lg transition-colors inline-block"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 bg-[#0B1326] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-[#AAB5C8] font-medium">
            Showing page <span className="font-bold text-[#F8FAFC]">{page}</span> of{" "}
            <span className="font-bold text-[#F8FAFC]">{totalPages}</span> ({totalCount} total issues)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-[#F8FAFC] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer font-semibold"
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>

            <span className="px-2 font-mono font-bold text-[#F8FAFC]">{page}</span>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-[#F8FAFC] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer font-semibold"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Assignment Modal */}
      {assignIssue && (
        <AssignModal
          isOpen={!!assignIssue}
          onClose={() => setAssignIssue(null)}
          issueId={assignIssue.id}
          issueTitle={assignIssue.title}
          currentAuthorityId={assignIssue.assignedAuthorityId}
          onSuccess={() => {
            setAssignIssue(null);
            loadIssues();
          }}
        />
      )}

      {/* Priority Modal */}
      {priorityIssue && (
        <PriorityModal
          isOpen={!!priorityIssue}
          onClose={() => setPriorityIssue(null)}
          issueId={priorityIssue.id}
          currentPriority={priorityIssue.priority}
          issueTitle={priorityIssue.title}
          onSuccess={() => {
            setPriorityIssue(null);
            loadIssues();
          }}
        />
      )}
      </div>
    </AdminLayout>
  );
};
