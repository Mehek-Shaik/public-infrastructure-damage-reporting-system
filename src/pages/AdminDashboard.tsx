import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { adminAPI, feedbackAPI } from "../api/client";
import { DashboardStats, AdminAnalytics, Issue } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { AssignModal } from "../components/AssignModal";
import { extractApiError, formatShortId, getCategoryLabel } from "../utils/format";
import {
  Users,
  CheckCircle2,
  Clock,
  Wrench,
  AlertTriangle,
  ArrowRight,
  UserCheck,
  TrendingUp,
  XCircle,
  BarChart3,
  RefreshCw,
  Star,
  AlertCircle,
  Flame,
  ShieldAlert,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [feedbackSummary, setFeedbackSummary] = useState<{
    averageRating: number;
    totalCount: number;
  }>({ averageRating: 0, totalCount: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assignIssue, setAssignIssue] = useState<Issue | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async (silent = false) => {
    if (!silent) setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);
    try {
      const [statsRes, analyticsRes, issuesRes, fbRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getAnalytics(),
        adminAPI.getAllIssues({ limit: 100 }),
        feedbackAPI.getAllFeedback().catch(() => ({
          items: [],
          averageRating: 0,
          totalCount: 0,
          ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        })),
      ]);
      setStats(statsRes.data);
      setAnalytics(analyticsRes.data);
      setIssues(issuesRes.data);
      setFeedbackSummary({
        averageRating: fbRes.averageRating,
        totalCount: fbRes.totalCount,
      });
    } catch (err) {
      setError(extractApiError(err, "Failed to load admin dashboard data."));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const unassignedIssues = issues.filter(
    (i) =>
      (!i.assignedAuthorityId || i.status === "SUBMITTED" || i.status === "UNDER_REVIEW") &&
      i.status !== "RESOLVED" &&
      i.status !== "REJECTED"
  );

  const totalUsers =
    (stats?.totalCitizens || 0) + (stats?.totalAuthorities || 0) + (stats?.totalAdmins || 0);

  const pendingTotal =
    (stats?.submittedIssues || 0) +
    (stats?.underReviewIssues || 0) +
    (stats?.assignedIssues || 0);

  const categoryData =
    analytics?.reportsByCategory.map((c) => ({
      name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
      count: c.count,
    })) || [];

  const statusColorMap: Record<string, string> = {
    SUBMITTED: "#579BFF",
    UNDER_REVIEW: "#6655F5",
    ASSIGNED: "#18C9B0",
    IN_PROGRESS: "#F97316",
    RESOLVED: "#22C55E",
    REJECTED: "#EF4444",
  };

  const statusData =
    analytics?.reportsByStatus.map((s) => ({
      name: s.status.replace(/_/g, " "),
      count: s.count,
      color: statusColorMap[s.status] || s.color,
    })) || [];

  const monthlyData = analytics?.monthlyTrend || [];

  const avgDaysDisplay =
    analytics && analytics.avgResolutionTimeHours > 0 ? analytics.avgResolutionTimeDays : "—";
  const avgHoursSubtitle =
    analytics && analytics.avgResolutionTimeHours > 0
      ? `${analytics.avgResolutionTimeHours} hours avg`
      : "No resolved reports yet";

  return (
    <AdminLayout
      title="Administration Overview"
      breadcrumb="Admin Console / Dashboard"
      actions={
        <>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[#F8FAFC] text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            to="/admin/analytics"
            className="btn-brand flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
          >
            <BarChart3 size={14} />
            <span>Analytics</span>
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#FCA5A5] text-xs">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Primary KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card surface-card-hover p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#AAB5C8] text-xs font-semibold">
              <span>Total Citizens</span>
              <span className="w-8 h-8 rounded-lg bg-[#579BFF]/15 text-[#579BFF] flex items-center justify-center">
                <Users size={16} />
              </span>
            </div>
            <p className="text-3xl font-bold text-[#F8FAFC] tabular-nums">{stats?.totalCitizens ?? 0}</p>
            <p className="text-[11px] text-[#AAB5C8]/80">
              {totalUsers} total accounts · {stats?.totalAdmins ?? 0} admins
            </p>
          </div>

          <div className="surface-card surface-card-hover p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#AAB5C8] text-xs font-semibold">
              <span>Total Authorities</span>
              <span className="w-8 h-8 rounded-lg bg-[#6655F5]/15 text-[#A59BFF] flex items-center justify-center">
                <UserCheck size={16} />
              </span>
            </div>
            <p className="text-3xl font-bold text-[#F8FAFC] tabular-nums">{stats?.totalAuthorities ?? 0}</p>
            <p className="text-[11px] text-[#AAB5C8]/80">Field officers registered</p>
          </div>

          <div className="surface-card surface-card-hover p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#AAB5C8] text-xs font-semibold">
              <span>Total Issues</span>
              <span className="w-8 h-8 rounded-lg bg-[#18C9B0]/15 text-[#18C9B0] flex items-center justify-center">
                <AlertTriangle size={16} />
              </span>
            </div>
            <p className="text-3xl font-bold text-[#F8FAFC] tabular-nums">{stats?.totalIssues ?? 0}</p>
            <p className="text-[11px] text-[#AAB5C8]/80">All recorded civic reports</p>
          </div>

          <div className="surface-card surface-card-hover p-5 space-y-1.5">
            <div className="flex items-center justify-between text-[#AAB5C8] text-xs font-semibold">
              <span>Avg Resolution Time</span>
              <span className="w-8 h-8 rounded-lg bg-[#22C55E]/15 text-[#4ADE80] flex items-center justify-center">
                <TrendingUp size={16} />
              </span>
            </div>
            <p className="text-3xl font-bold text-[#4ADE80] tabular-nums">{avgDaysDisplay}</p>
            <p className="text-[11px] text-[#AAB5C8]/80">{avgHoursSubtitle}</p>
          </div>
        </div>

        {/* Status & Priority KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-xl border border-[#579BFF]/30 bg-[#579BFF]/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#8DBDFF] uppercase tracking-wide">
              <span>Pending</span>
              <Clock size={14} />
            </div>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">{pendingTotal}</p>
          </div>

          <div className="p-4 rounded-xl border border-[#F97316]/30 bg-[#F97316]/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#FDBA74] uppercase tracking-wide">
              <span>In Progress</span>
              <Wrench size={14} />
            </div>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">{stats?.inProgressIssues ?? 0}</p>
          </div>

          <div className="p-4 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#86EFAC] uppercase tracking-wide">
              <span>Resolved</span>
              <CheckCircle2 size={14} />
            </div>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">{stats?.resolvedIssues ?? 0}</p>
          </div>

          <div className="p-4 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#FCA5A5] uppercase tracking-wide">
              <span>Rejected</span>
              <XCircle size={14} />
            </div>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">{stats?.rejectedIssues ?? 0}</p>
          </div>

          <div className="p-4 rounded-xl border border-[#F97316]/30 bg-[#F97316]/12">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#FDBA74] uppercase tracking-wide">
              <span>High Priority</span>
              <Flame size={14} />
            </div>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">{stats?.highPriorityIssues ?? 0}</p>
          </div>

          <div className="p-4 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#FCA5A5] uppercase tracking-wide">
              <span>Critical</span>
              <ShieldAlert size={14} />
            </div>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">{stats?.criticalIssues ?? 0}</p>
          </div>
        </div>

        {/* Citizen Satisfaction Banner */}
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-300 flex items-center justify-center shrink-0">
              <Star size={19} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#F8FAFC]">Citizen Satisfaction Rating</p>
              <p className="text-xs text-[#AAB5C8]">
                {feedbackSummary.totalCount > 0
                  ? `${feedbackSummary.averageRating.toFixed(1)} / 5.0 average across ${feedbackSummary.totalCount} verified feedback submission(s)`
                  : "No citizen feedback ratings submitted yet."}
              </p>
            </div>
          </div>
          <Link
            to="/admin/feedback"
            className="text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors flex items-center gap-1"
          >
            <span>View Feedback</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">Issues by Category</h2>
            <div className="h-56 w-full">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <XAxis
                      type="number"
                      tick={{ fontSize: 10, fill: "#AAB5C8" }}
                      axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fontSize: 10, fill: "#AAB5C8" }}
                      axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                      tickLine={false}
                      width={100}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.04)" }}
                      contentStyle={{
                        backgroundColor: "#101A30",
                        color: "#F8FAFC",
                        borderRadius: "10px",
                        fontSize: "12px",
                        border: "1px solid rgba(148,163,184,0.25)",
                      }}
                      itemStyle={{ color: "#F8FAFC" }}
                    />
                    <Bar dataKey="count" fill="#579BFF" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                  No category data yet.
                </div>
              )}
            </div>
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">Issues by Status</h2>
            <div className="h-56 w-full">
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={72}
                      stroke="#101A30"
                      strokeWidth={2}
                      label={{ fill: "#F8FAFC", fontSize: 10 }}
                    >
                      {statusData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#101A30",
                        color: "#F8FAFC",
                        borderRadius: "10px",
                        fontSize: "12px",
                        border: "1px solid rgba(148,163,184,0.25)",
                      }}
                      itemStyle={{ color: "#F8FAFC" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                  No status data yet.
                </div>
              )}
            </div>
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">Monthly Trend</h2>
            <div className="h-56 w-full">
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 10, fill: "#AAB5C8" }}
                      axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#AAB5C8" }}
                      axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#101A30",
                        color: "#F8FAFC",
                        borderRadius: "10px",
                        fontSize: "12px",
                        border: "1px solid rgba(148,163,184,0.25)",
                      }}
                      itemStyle={{ color: "#F8FAFC" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", color: "#AAB5C8" }} />
                    <Line type="monotone" dataKey="submitted" stroke="#579BFF" strokeWidth={2.5} dot={{ r: 3 }} name="Submitted" />
                    <Line type="monotone" dataKey="resolved" stroke="#22C55E" strokeWidth={2.5} dot={{ r: 3 }} name="Resolved" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                  No trend data yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Triage Queue + Authority Workload */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Triage & Assignment Queue</h2>
                <p className="text-xs text-[#AAB5C8]">{unassignedIssues.length} needing assignment or review</p>
              </div>
              <Link to="/admin/issues" className="text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors">
                View All
              </Link>
            </div>

            {isLoading ? (
              <p className="text-xs text-[#AAB5C8]/70 py-8 text-center">Loading queue...</p>
            ) : unassignedIssues.length === 0 ? (
              <p className="text-xs text-[#AAB5C8]/70 py-8 text-center">All active reports are assigned.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {unassignedIssues.slice(0, 6).map((issue) => (
                  <div key={issue.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono text-[#AAB5C8]/80">#{formatShortId(issue.id)}</span>
                        <span className="text-[10px] font-semibold text-[#8DBDFF]">{getCategoryLabel(issue)}</span>
                        <PriorityBadge priority={issue.priority} size="sm" />
                      </div>
                      <Link
                        to={`/issues/${issue.id}`}
                        className="text-xs font-bold text-[#F8FAFC] hover:text-[#67E8D6] truncate block transition-colors"
                      >
                        {issue.title}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssignIssue(issue)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#6655F5]/20 border border-[#6655F5]/35 hover:bg-[#6655F5]/30 text-[#C4BDFF] text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                    >
                      Assign
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Authority Workload</h2>
                <p className="text-xs text-[#AAB5C8]">Live assignment distribution across officers</p>
              </div>
              <Link to="/admin/authorities" className="text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors">
                Manage
              </Link>
            </div>

            {!analytics || analytics.authoritiesPerformance.length === 0 ? (
              <p className="text-xs text-[#AAB5C8]/70 py-8 text-center">No authority accounts registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-[#AAB5C8] border-b border-white/10">
                      <th className="py-2 pr-3">Officer</th>
                      <th className="py-2 px-2 text-center">Assigned</th>
                      <th className="py-2 px-2 text-center">Active</th>
                      <th className="py-2 pl-2 text-center">Resolved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {analytics.authoritiesPerformance.map((a) => (
                      <tr key={a.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-[#F8FAFC]">{a.name}</p>
                          <p className="text-[10px] text-[#AAB5C8]/80">{a.email}</p>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-[#67E8D6]">
                          {a.assignedCount}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-[#FDBA74]">
                          {a.inProgressCount}
                        </td>
                        <td className="py-2.5 pl-2 text-center font-mono font-bold text-[#86EFAC]">
                          {a.resolvedCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {assignIssue && (
        <AssignModal
          isOpen={!!assignIssue}
          onClose={() => setAssignIssue(null)}
          issueId={assignIssue.id}
          issueTitle={assignIssue.title}
          currentAuthorityId={assignIssue.assignedAuthorityId}
          onSuccess={() => {
            setAssignIssue(null);
            loadDashboard(true);
          }}
        />
      )}
    </AdminLayout>
  );
};
