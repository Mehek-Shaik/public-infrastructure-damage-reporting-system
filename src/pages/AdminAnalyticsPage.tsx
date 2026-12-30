import React, { useEffect, useState } from "react";
import { AdminLayout } from "../layouts/AdminLayout";
import { adminAPI } from "../api/client";
import { AdminAnalytics } from "../types";
import { extractApiError } from "../utils/format";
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
import { AlertCircle, BarChart3, Clock, RefreshCw } from "lucide-react";

export const AdminAnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminAPI.getAnalytics();
      setAnalytics(res.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load analytics data."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const unresolvedCount = analytics
    ? analytics.pendingIssues + analytics.inProgressIssues
    : 0;

  const resolvedVsUnresolved = analytics
    ? [
        { name: "Resolved", count: analytics.resolvedIssues, color: "#059669" },
        { name: "Unresolved", count: unresolvedCount, color: "#f59e0b" },
        { name: "Rejected", count: analytics.rejectedIssues, color: "#e11d48" },
      ].filter((d) => d.count > 0)
    : [];

  return (
    <AdminLayout
      title="Analytics & Performance"
      breadcrumb="Admin Console / Analytics"
      actions={
        <button
          type="button"
          onClick={loadAnalytics}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Headline Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500">Total Reports</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{analytics?.totalIssues ?? 0}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500">Resolution Rate</p>
            <p className="text-3xl font-bold text-emerald-700 mt-1">
              {analytics && analytics.totalIssues > 0
                ? `${Math.round((analytics.resolvedIssues / analytics.totalIssues) * 100)}%`
                : "—"}
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Clock size={13} />
              <span>Avg Resolution Time</span>
            </p>
            <p className="text-3xl font-bold text-blue-700 mt-1">
              {analytics && analytics.avgResolutionTimeHours > 0
                ? analytics.avgResolutionTimeDays
                : "—"}
            </p>
            <p className="text-[11px] text-slate-400">
              {analytics && analytics.avgResolutionTimeHours > 0
                ? `${analytics.avgResolutionTimeHours} hours average`
                : "No resolved reports yet"}
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500">Open Backlog</p>
            <p className="text-3xl font-bold text-amber-700 mt-1">{unresolvedCount}</p>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-xl border border-slate-200 py-16 flex items-center justify-center gap-2 text-xs text-slate-400">
            <RefreshCw size={16} className="animate-spin text-blue-600" />
            <span>Computing analytics from Firestore...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Issues by Category */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Issues by Category</h2>
              <div className="h-64 w-full">
                {analytics && analytics.reportsByCategory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.reportsByCategory} layout="vertical" margin={{ left: 20, right: 16 }}>
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#334155" }} width={120} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2563eb" radius={[0, 5, 5, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No category records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Issues by Status */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Issues by Status</h2>
              <div className="h-64 w-full">
                {analytics && analytics.reportsByStatus.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.reportsByStatus.map((s) => ({
                        ...s,
                        label: s.status.replace(/_/g, " "),
                      }))}
                      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                    >
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                        {analytics.reportsByStatus.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No status records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Issues by Priority */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Issues by Priority</h2>
              <div className="h-64 w-full">
                {analytics && analytics.reportsByPriority.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.reportsByPriority}
                        dataKey="count"
                        nameKey="priority"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {analytics.reportsByPriority.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No priority records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Resolved vs Unresolved */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Resolved vs Unresolved</h2>
              <div className="h-64 w-full">
                {resolvedVsUnresolved.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={resolvedVsUnresolved}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={80}
                        label
                      >
                        {resolvedVsUnresolved.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No resolution comparison data yet.
                  </div>
                )}
              </div>
            </div>

            {/* Monthly Reports Trend */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3 lg:col-span-2">
              <h2 className="text-sm font-bold text-slate-900">Monthly Reports Trend</h2>
              <div className="h-64 w-full">
                {analytics && analytics.monthlyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.monthlyTrend} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line type="monotone" dataKey="submitted" stroke="#2563eb" strokeWidth={2.5} name="Submitted" />
                      <Line type="monotone" dataKey="resolved" stroke="#059669" strokeWidth={2.5} name="Resolved" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No monthly trend data yet.
                  </div>
                )}
              </div>
            </div>

            {/* Authority Workload Chart */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 size={16} className="text-blue-700" />
                  <span>Authority Workload Distribution</span>
                </h2>
              </div>
              <div className="h-64 w-full">
                {analytics && analytics.authoritiesPerformance.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.authoritiesPerformance} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="assignedCount" fill="#2563eb" name="Total Assigned" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="inProgressCount" fill="#6366f1" name="In Progress" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="resolvedCount" fill="#059669" name="Resolved" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No authority accounts registered yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
