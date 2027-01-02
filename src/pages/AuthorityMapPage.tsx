import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AuthorityLayout } from "../layouts/AuthorityLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { authorityAPI, categoryAPI } from "../api/client";
import { Category, Issue } from "../types";
import { LeafletMap } from "../components/LeafletMap";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { SafeImage } from "../components/SafeImage";
import { useAuth } from "../context/AuthContext";
import { extractApiError, formatShortId, getCategoryLabel } from "../utils/format";
import {
  MapPin,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

export const AuthorityMapPage: React.FC = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [issuesRes, catRes] = await Promise.all([
        authorityAPI.getAssignedIssues({ limit: 200 }),
        categoryAPI.getAll(false),
      ]);
      setIssues(issuesRes.data);
      setCategories(catRes.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load issue map data."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredIssues = useMemo(() => {
    return issues.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && item.priority !== priorityFilter) return false;
      if (categoryFilter !== "ALL" && getCategoryLabel(item).toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      return Number.isFinite(item.latitude) && Number.isFinite(item.longitude);
    });
  }, [issues, statusFilter, categoryFilter, priorityFilter]);

  const categoryOptions = useMemo(() => {
    const names = new Set<string>();
    categories.forEach((c) => names.add(c.name));
    issues.forEach((i) => names.add(getCategoryLabel(i)));
    return Array.from(names).sort();
  }, [categories, issues]);

  const hasFilters = statusFilter !== "ALL" || categoryFilter !== "ALL" || priorityFilter !== "ALL";

  const Layout = user?.role === "ADMIN" ? AdminLayout : AuthorityLayout;

  return (
    <Layout
      title="Operations Map"
      breadcrumb={user?.role === "ADMIN" ? "Admin Console / Operations Map" : "Authority Portal / Operations Map"}
      actions={
        <button
          type="button"
          onClick={loadData}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-[#101A30] hover:bg-[#162340] text-xs font-semibold text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-[#67E8D6]" : ""} />
          <span>Refresh</span>
        </button>
      }
    >
      <div className="space-y-5">
        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/35 text-[#FCA5A5] text-xs">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="surface-card rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC] mr-1">
            <MapPin size={15} className="text-[#67E8D6]" />
            <span>{filteredIssues.length} plotted</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter map by status"
            className="text-xs input-midnight rounded-lg px-3 py-2"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter map by category"
            className="text-xs input-midnight rounded-lg px-3 py-2"
          >
            <option value="ALL">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter map by priority"
            className="text-xs input-midnight rounded-lg px-3 py-2"
          >
            <option value="ALL">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("ALL");
                setCategoryFilter("ALL");
                setPriorityFilter("ALL");
              }}
              className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-[#AAB5C8] hover:text-[#F8FAFC] bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Map + Selected Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 surface-card rounded-xl p-3">
            {isLoading ? (
              <div className="h-[520px] flex items-center justify-center text-xs text-[#AAB5C8] gap-2">
                <RefreshCw size={16} className="animate-spin text-[#67E8D6]" />
                <span>Loading map markers...</span>
              </div>
            ) : (
              <LeafletMap
                mode="viewer"
                height="520px"
                issues={filteredIssues}
                selectedIssueId={selectedIssue?.id}
                onSelectIssue={(issue) => setSelectedIssue(issue)}
              />
            )}
          </div>

          <div className="surface-card rounded-xl p-4 flex flex-col max-h-[546px]">
            <h2 className="text-sm font-bold text-[#F8FAFC] pb-3 border-b border-white/10">
              {selectedIssue ? "Selected Report" : "Reports in View"}
            </h2>

            {selectedIssue ? (
              <div className="pt-4 space-y-3 overflow-y-auto flex-1">
                {selectedIssue.imageUrl && (
                  <SafeImage
                    src={selectedIssue.imageUrl}
                    alt={selectedIssue.title}
                    className="w-full h-36 object-cover rounded-lg border border-white/10"
                    fallbackClassName="w-full h-36 rounded-lg border border-white/10"
                    fallbackLabel="Photo unavailable"
                  />
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#AAB5C8]">
                    #{formatShortId(selectedIssue.id)}
                  </span>
                  <StatusBadge status={selectedIssue.status} size="sm" />
                  <PriorityBadge priority={selectedIssue.priority} size="sm" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#8DBDFF]">{getCategoryLabel(selectedIssue)}</p>
                  <h3 className="text-sm font-bold text-[#F8FAFC] mt-0.5">{selectedIssue.title}</h3>
                  <p className="text-xs text-[#AAB5C8] mt-1 line-clamp-3">{selectedIssue.description}</p>
                </div>
                <p className="text-xs text-[#AAB5C8] flex items-start gap-1.5">
                  <MapPin size={13} className="shrink-0 mt-0.5 text-[#67E8D6]" />
                  <span>{selectedIssue.address}</span>
                </p>
                <div className="pt-2 flex flex-col gap-2">
                  <Link
                    to={`/issues/${selectedIssue.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg btn-brand text-xs font-semibold"
                  >
                    <span>Open Full Report</span>
                    <ArrowRight size={13} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedIssue(null)}
                    className="w-full px-3 py-2 rounded-lg border border-white/15 bg-[#0B1326] text-xs font-semibold text-[#F8FAFC] hover:bg-[#162340] transition-colors cursor-pointer"
                  >
                    Show All Reports
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-white/5 overflow-y-auto flex-1 mt-1">
                {filteredIssues.length === 0 ? (
                  <p className="text-xs text-[#AAB5C8] py-8 text-center">
                    No reports match the current filters.
                  </p>
                ) : (
                  filteredIssues.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIssue(item)}
                      className="w-full text-left py-3 px-2 hover:bg-white/[0.04] rounded-lg transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#8DBDFF] truncate">
                          {getCategoryLabel(item)}
                        </span>
                        <StatusBadge status={item.status} size="sm" />
                      </div>
                      <p className="text-xs font-bold text-[#F8FAFC] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#AAB5C8] truncate">{item.address}</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};
