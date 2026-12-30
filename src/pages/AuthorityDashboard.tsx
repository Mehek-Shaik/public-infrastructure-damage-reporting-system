import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthorityLayout } from "../layouts/AuthorityLayout";
import { authorityAPI } from "../api/client";
import { AuthorityStats, Issue } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { LeafletMap } from "../components/LeafletMap";
import { StatusUpdateModal } from "../components/StatusUpdateModal";
import { SafeImage } from "../components/SafeImage";
import { useAuth } from "../context/AuthContext";
import { extractApiError, formatShortId, getCategoryLabel } from "../utils/format";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  HardHat,
  Clock,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Calendar,
  ArrowRight,
  Search,
  ListTodo,
  RefreshCw,
  AlertCircle,
  XCircle,
  Inbox,
  Flame,
  ShieldAlert,
} from "lucide-react";

export const AuthorityDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AuthorityStats | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [activeIssue, setActiveIssue] = useState<Issue | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, issuesRes] = await Promise.all([
        authorityAPI.getStats(),
        authorityAPI.getAssignedIssues({ limit: 15 }),
      ]);
      setStats(statsRes.data);
      setIssues(issuesRes.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load authority dashboard data."));
    } finally {
      setIsLoading(false);
    }
  };

  const filteredIssues = issues.filter((issue) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      issue.title.toLowerCase().includes(q) ||
      issue.address.toLowerCase().includes(q) ||
      issue.id.toLowerCase().includes(q) ||
      getCategoryLabel(issue).toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || issue.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatDate = (isoString: string) => {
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

  const statusChartData = stats
    ? [
        { name: "Submitted", count: stats.submitted, color: "#f59e0b" },
        { name: "Under Review", count: stats.pendingReview, color: "#7c3aed" },
        { name: "Assigned", count: stats.assigned, color: "#2563eb" },
        { name: "In Progress", count: stats.inProgress, color: "#4f46e5" },
        { name: "Resolved", count: stats.resolved, color: "#059669" },
        { name: "Rejected", count: stats.rejected, color: "#e11d48" },
      ]
    : [];

  const categoryChartData = stats
    ? Object.entries(stats.categoryBreakdown)
        .map(([cat, count]) => ({ name: cat, count }))
        .sort((a, b) => b.count - a.count)
    : [];

  const kpiCards = [
    { label: "Total Issues", value: stats?.totalIssues ?? 0, sub: "In your queue", icon: ListTodo, tone: "text-slate-900", iconBg: "bg-slate-100 text-slate-700" },
    { label: "New Submissions", value: stats?.submitted ?? 0, sub: "Awaiting triage", icon: Inbox, tone: "text-amber-700", iconBg: "bg-amber-50 text-amber-600" },
    { label: "Under Review", value: stats?.pendingReview ?? 0, sub: "Inspecting now", icon: Clock, tone: "text-violet-700", iconBg: "bg-violet-50 text-violet-600" },
    { label: "Assigned Issues", value: stats?.assigned ?? 0, sub: "Ready for crew", icon: HardHat, tone: "text-blue-700", iconBg: "bg-blue-50 text-blue-600" },
    { label: "In Progress", value: stats?.inProgress ?? 0, sub: "Active field work", icon: Wrench, tone: "text-indigo-700", iconBg: "bg-indigo-50 text-indigo-600" },
    { label: "Resolved", value: stats?.resolved ?? 0, sub: "Verified complete", icon: CheckCircle2, tone: "text-emerald-700", iconBg: "bg-emerald-50 text-emerald-600" },
    { label: "Rejected", value: stats?.rejected ?? 0, sub: "Closed invalid", icon: XCircle, tone: "text-rose-700", iconBg: "bg-rose-50 text-rose-600" },
    { label: "High Priority", value: stats?.highPriority ?? 0, sub: "Elevated risk", icon: Flame, tone: "text-orange-700", iconBg: "bg-orange-50 text-orange-600" },
    { label: "Critical Issues", value: stats?.criticalPriority ?? 0, sub: "Immediate action", icon: ShieldAlert, tone: "text-red-700", iconBg: "bg-red-50 text-red-600" },
  ];

  return (
    <AuthorityLayout
      title="Operations Dashboard"
      breadcrumb={`Authority Portal / ${user?.department || "Field Operations"}`}
      actions={
        <>
          <button
            type="button"
            onClick={loadDashboardData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            to="/authority/issues"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
          >
            <ListTodo size={14} />
            <span>Issue Queue</span>
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
            <div className="flex items-center gap-2.5 text-xs">
              <AlertCircle size={18} className="text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadDashboardData}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* All 9 Real Authority KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          {kpiCards.map(({ label, value, sub, icon: Icon, tone, iconBg }) => (
            <div
              key={label}
              className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  {label}
                </span>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                  <Icon size={15} />
                </div>
              </div>
              <div className="mt-3">
                <p className={`text-2xl font-bold ${tone}`}>{value}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
              </div>
            </div>
          ))}

          <div className="bg-red-50/60 p-4 rounded-xl border border-red-200 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-red-700 uppercase tracking-wide">
                Overdue (&gt;48h)
              </span>
              <div className="w-7 h-7 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={15} />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-red-700">{stats?.overdueHighPriority ?? 0}</p>
              <p className="text-[11px] text-red-600 mt-0.5">High / Critical open</p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Issues by Workflow Status</h2>
                <p className="text-xs text-slate-500">Live Firestore queue breakdown</p>
              </div>
              <span className="text-xs font-mono text-slate-400">{stats?.totalIssues ?? 0} total</span>
            </div>
            <div className="h-56 w-full">
              {statusChartData.some((d) => d.count > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusChartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        borderRadius: "8px",
                        fontSize: "12px",
                        border: "none",
                      }}
                    />
                    <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                      {statusChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No report data in queue yet.
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Issues by Category</h2>
                <p className="text-xs text-slate-500">Report volume across damage types</p>
              </div>
              <Link
                to="/authority/map"
                className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
              >
                <span>Open Map</span>
                <ArrowRight size={12} />
              </Link>
            </div>
            <div className="h-56 w-full">
              {categoryChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 20, bottom: 4 }}
                  >
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#334155" }} width={110} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        borderRadius: "8px",
                        fontSize: "12px",
                        border: "none",
                      }}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No categorized reports in queue yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Map Preview */}
        {issues.length > 0 && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-blue-700" />
                <h2 className="text-sm font-bold text-slate-900">Active Work Sites</h2>
              </div>
              <Link
                to="/authority/map"
                className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
              >
                <span>Full Operations Map</span>
                <ArrowRight size={12} />
              </Link>
            </div>
            <LeafletMap mode="viewer" height="320px" issues={issues} />
          </div>
        )}

        {/* Recent Queue */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Queue Tasks</h2>
              <p className="text-xs text-slate-500">
                Inspect citizen submissions and advance valid workflow statuses
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search queue..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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

          {isLoading ? (
            <div className="py-10 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
              <RefreshCw size={18} className="animate-spin text-blue-600" />
              <span>Loading work queue...</span>
            </div>
          ) : filteredIssues.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No incidents match your filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors rounded-lg px-2"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {issue.imageUrl ? (
                      <SafeImage
                        src={issue.imageUrl}
                        alt={issue.title}
                        className="w-14 h-14 rounded-lg object-cover shrink-0 border border-slate-200"
                        fallbackClassName="w-14 h-14 rounded-lg shrink-0 border border-slate-200"
                        fallbackLabel=""
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <HardHat size={20} />
                      </div>
                    )}

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400">
                          #{formatShortId(issue.id)}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          {getCategoryLabel(issue)}
                        </span>
                        <PriorityBadge priority={issue.priority} size="sm" />
                        <StatusBadge status={issue.status} size="sm" />
                      </div>
                      <Link
                        to={`/issues/${issue.id}`}
                        className="text-sm font-bold text-slate-900 hover:text-blue-700 block truncate"
                      >
                        {issue.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1 truncate max-w-xs">
                          <MapPin size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate">{issue.address}</span>
                        </span>
                        <span className="flex items-center gap-1 text-[11px] font-mono">
                          <Calendar size={12} className="text-slate-400" />
                          {formatDate(issue.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    {issue.status !== "RESOLVED" && issue.status !== "REJECTED" && (
                      <button
                        type="button"
                        onClick={() => setActiveIssue(issue)}
                        className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Wrench size={12} />
                        <span>Update Status</span>
                      </button>
                    )}
                    <Link
                      to={`/issues/${issue.id}`}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                    >
                      <span>Inspect</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {activeIssue && (
        <StatusUpdateModal
          isOpen={!!activeIssue}
          onClose={() => setActiveIssue(null)}
          issueId={activeIssue.id}
          currentStatus={activeIssue.status}
          issueTitle={activeIssue.title}
          onSuccess={() => {
            setActiveIssue(null);
            loadDashboardData();
          }}
        />
      )}
    </AuthorityLayout>
  );
};
