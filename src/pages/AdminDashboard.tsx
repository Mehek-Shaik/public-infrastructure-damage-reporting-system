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

  const statusData =
    analytics?.reportsByStatus.map((s) => ({
      name: s.status.replace(/_/g, " "),
      count: s.count,
      color: s.color,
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
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            to="/admin/analytics"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            <BarChart3 size={14} />
            <span>Analytics</span>
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Primary KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Citizens</span>
              <Users size={16} className="text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{stats?.totalCitizens ?? 0}</p>
            <p className="text-[11px] text-slate-400">
              {totalUsers} total accounts · {stats?.totalAdmins ?? 0} admins
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Authorities</span>
              <UserCheck size={16} className="text-indigo-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{stats?.totalAuthorities ?? 0}</p>
            <p className="text-[11px] text-slate-400">Field officers registered</p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Issues</span>
              <AlertTriangle size={16} className="text-slate-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{stats?.totalIssues ?? 0}</p>
            <p className="text-[11px] text-slate-400">All recorded civic reports</p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Avg Resolution Time</span>
              <TrendingUp size={16} className="text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-emerald-700">{avgDaysDisplay}</p>
            <p className="text-[11px] text-slate-400">{avgHoursSubtitle}</p>
          </div>
        </div>

        {/* Status & Priority KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/40">
            <div className="flex items-center justify-between text-[11px] font-semibold text-amber-700 uppercase">
              <span>Pending</span>
              <Clock size={14} />
            </div>
            <p className="text-2xl font-bold text-amber-900 mt-1">{pendingTotal}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/40">
            <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700 uppercase">
              <span>In Progress</span>
              <Wrench size={14} />
            </div>
            <p className="text-2xl font-bold text-indigo-900 mt-1">{stats?.inProgressIssues ?? 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 uppercase">
              <span>Resolved</span>
              <CheckCircle2 size={14} />
            </div>
            <p className="text-2xl font-bold text-emerald-900 mt-1">{stats?.resolvedIssues ?? 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/40">
            <div className="flex items-center justify-between text-[11px] font-semibold text-rose-700 uppercase">
              <span>Rejected</span>
              <XCircle size={14} />
            </div>
            <p className="text-2xl font-bold text-rose-900 mt-1">{stats?.rejectedIssues ?? 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-orange-200 bg-orange-50/40">
            <div className="flex items-center justify-between text-[11px] font-semibold text-orange-700 uppercase">
              <span>High Priority</span>
              <Flame size={14} />
            </div>
            <p className="text-2xl font-bold text-orange-900 mt-1">{stats?.highPriorityIssues ?? 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-red-200 bg-red-50/40">
            <div className="flex items-center justify-between text-[11px] font-semibold text-red-700 uppercase">
              <span>Critical</span>
              <ShieldAlert size={14} />
            </div>
            <p className="text-2xl font-bold text-red-900 mt-1">{stats?.criticalIssues ?? 0}</p>
          </div>
        </div>

        {/* Citizen Satisfaction Banner */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Star size={19} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Citizen Satisfaction Rating</p>
              <p className="text-xs text-slate-500">
                {feedbackSummary.totalCount > 0
                  ? `${feedbackSummary.averageRating.toFixed(1)} / 5.0 average across ${feedbackSummary.totalCount} verified feedback submission(s)`
                  : "No citizen feedback ratings submitted yet."}
              </p>
            </div>
          </div>
          <Link
            to="/admin/feedback"
            className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
          >
            <span>View Feedback</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Issues by Category</h2>
            <div className="h-56 w-full">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#334155" }} width={100} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No category data yet.
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Issues by Status</h2>
            <div className="h-56 w-full">
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={72} label>
                      {statusData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No status data yet.
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Monthly Trend</h2>
            <div className="h-56 w-full">
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#64748b" }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Line type="monotone" dataKey="submitted" stroke="#2563eb" strokeWidth={2} name="Submitted" />
                    <Line type="monotone" dataKey="resolved" stroke="#059669" strokeWidth={2} name="Resolved" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No trend data yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Triage Queue + Authority Workload */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Triage & Assignment Queue</h2>
                <p className="text-xs text-slate-500">{unassignedIssues.length} needing assignment or review</p>
              </div>
              <Link to="/admin/issues" className="text-xs font-semibold text-blue-700 hover:underline">
                View All
              </Link>
            </div>

            {isLoading ? (
              <p className="text-xs text-slate-400 py-8 text-center">Loading queue...</p>
            ) : unassignedIssues.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">All active reports are assigned.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {unassignedIssues.slice(0, 6).map((issue) => (
                  <div key={issue.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono text-slate-400">#{formatShortId(issue.id)}</span>
                        <span className="text-[10px] font-semibold text-blue-700">{getCategoryLabel(issue)}</span>
                        <PriorityBadge priority={issue.priority} size="sm" />
                      </div>
                      <Link
                        to={`/issues/${issue.id}`}
                        className="text-xs font-bold text-slate-900 hover:text-blue-700 truncate block"
                      >
                        {issue.title}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssignIssue(issue)}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      Assign
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Authority Workload</h2>
                <p className="text-xs text-slate-500">Live assignment distribution across officers</p>
              </div>
              <Link to="/admin/authorities" className="text-xs font-semibold text-blue-700 hover:underline">
                Manage
              </Link>
            </div>

            {!analytics || analytics.authoritiesPerformance.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No authority accounts registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      <th className="py-2 pr-3">Officer</th>
                      <th className="py-2 px-2 text-center">Assigned</th>
                      <th className="py-2 px-2 text-center">Active</th>
                      <th className="py-2 pl-2 text-center">Resolved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.authoritiesPerformance.map((a) => (
                      <tr key={a.id}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-slate-900">{a.name}</p>
                          <p className="text-[10px] text-slate-400">{a.email}</p>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-700">
                          {a.assignedCount}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-indigo-700">
                          {a.inProgressCount}
                        </td>
                        <td className="py-2.5 pl-2 text-center font-mono font-bold text-emerald-700">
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
