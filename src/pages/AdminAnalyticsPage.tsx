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

  const statusColorMap: Record<string, string> = {
    SUBMITTED: "#579BFF",
    UNDER_REVIEW: "#6655F5",
    ASSIGNED: "#18C9B0",
    IN_PROGRESS: "#F97316",
    RESOLVED: "#22C55E",
    REJECTED: "#EF4444",
  };

  const tooltipStyle = {
    backgroundColor: "#101A30",
    color: "#F8FAFC",
    borderRadius: "10px",
    fontSize: "12px",
    border: "1px solid rgba(148,163,184,0.25)",
  };

  const resolvedVsUnresolved = analytics
    ? [
        { name: "Resolved", count: analytics.resolvedIssues, color: "#22C55E" },
        { name: "Unresolved", count: unresolvedCount, color: "#F97316" },
        { name: "Rejected", count: analytics.rejectedIssues, color: "#EF4444" },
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
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#F8FAFC] cursor-pointer transition-colors"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Headline Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card surface-card-hover p-5">
            <p className="text-xs font-semibold text-[#AAB5C8]">Total Reports</p>
            <p className="text-3xl font-bold text-[#F8FAFC] tabular-nums mt-1">{analytics?.totalIssues ?? 0}</p>
          </div>
          <div className="surface-card surface-card-hover p-5">
            <p className="text-xs font-semibold text-[#AAB5C8]">Resolution Rate</p>
            <p className="text-3xl font-bold text-[#4ADE80] tabular-nums mt-1">
              {analytics && analytics.totalIssues > 0
                ? `${Math.round((analytics.resolvedIssues / analytics.totalIssues) * 100)}%`
                : "—"}
            </p>
          </div>
          <div className="surface-card surface-card-hover p-5">
            <p className="text-xs font-semibold text-[#AAB5C8] flex items-center gap-1">
              <Clock size={13} />
              <span>Avg Resolution Time</span>
            </p>
            <p className="text-3xl font-bold text-[#8DBDFF] tabular-nums mt-1">
              {analytics && analytics.avgResolutionTimeHours > 0
                ? analytics.avgResolutionTimeDays
                : "—"}
            </p>
            <p className="text-[11px] text-[#AAB5C8]/80">
              {analytics && analytics.avgResolutionTimeHours > 0
                ? `${analytics.avgResolutionTimeHours} hours average`
                : "No resolved reports yet"}
            </p>
          </div>
          <div className="surface-card surface-card-hover p-5">
            <p className="text-xs font-semibold text-[#AAB5C8]">Open Backlog</p>
            <p className="text-3xl font-bold text-[#FDBA74] tabular-nums mt-1">{unresolvedCount}</p>
          </div>
        </div>

        {isLoading ? (
          <div className="surface-card py-16 flex items-center justify-center gap-2 text-xs text-[#AAB5C8]">
            <RefreshCw size={16} className="animate-spin text-[#579BFF]" />
            <span>Computing analytics from Firestore...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Issues by Category */}
            <div className="surface-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">Issues by Category</h2>
              <div className="h-64 w-full">
                {analytics && analytics.reportsByCategory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.reportsByCategory} layout="vertical" margin={{ left: 20, right: 16 }}>
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: "#AAB5C8" }}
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
                        width={120}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.04)" }}
                        contentStyle={tooltipStyle}
                        itemStyle={{ color: "#F8FAFC" }}
                      />
                      <Bar dataKey="count" fill="#579BFF" radius={[0, 5, 5, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                    No category records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Issues by Status */}
            <div className="surface-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">Issues by Status</h2>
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
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: "#AAB5C8" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#AAB5C8" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.04)" }}
                        contentStyle={tooltipStyle}
                        itemStyle={{ color: "#F8FAFC" }}
                      />
                      <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                        {analytics.reportsByStatus.map((entry, idx) => (
                          <Cell key={idx} fill={statusColorMap[entry.status] || entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                    No status records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Issues by Priority */}
            <div className="surface-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">Issues by Priority</h2>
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
                        stroke="#101A30"
                        strokeWidth={2}
                        label={{ fill: "#F8FAFC", fontSize: 11 }}
                      >
                        {analytics.reportsByPriority.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "#F8FAFC" }} />
                      <Legend wrapperStyle={{ fontSize: "11px", color: "#AAB5C8" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                    No priority records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Resolved vs Unresolved */}
            <div className="surface-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">Resolved vs Unresolved</h2>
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
                        stroke="#101A30"
                        strokeWidth={2}
                        label={{ fill: "#F8FAFC", fontSize: 11 }}
                      >
                        {resolvedVsUnresolved.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "#F8FAFC" }} />
                      <Legend wrapperStyle={{ fontSize: "11px", color: "#AAB5C8" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                    No resolution comparison data yet.
                  </div>
                )}
              </div>
            </div>

            {/* Monthly Reports Trend */}
            <div className="surface-card p-5 space-y-3 lg:col-span-2">
              <h2 className="text-sm font-bold text-[#F8FAFC]">Monthly Reports Trend</h2>
              <div className="h-64 w-full">
                {analytics && analytics.monthlyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.monthlyTrend} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: "#AAB5C8" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#AAB5C8" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "#F8FAFC" }} />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#AAB5C8" }} />
                      <Line type="monotone" dataKey="submitted" stroke="#579BFF" strokeWidth={2.5} dot={{ r: 3 }} name="Submitted" />
                      <Line type="monotone" dataKey="resolved" stroke="#22C55E" strokeWidth={2.5} dot={{ r: 3 }} name="Resolved" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                    No monthly trend data yet.
                  </div>
                )}
              </div>
            </div>

            {/* Authority Workload Chart */}
            <div className="surface-card p-5 space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <BarChart3 size={16} className="text-[#18C9B0]" />
                  <span>Authority Workload Distribution</span>
                </h2>
              </div>
              <div className="h-64 w-full">
                {analytics && analytics.authoritiesPerformance.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.authoritiesPerformance} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#AAB5C8" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#AAB5C8" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.04)" }}
                        contentStyle={tooltipStyle}
                        itemStyle={{ color: "#F8FAFC" }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#AAB5C8" }} />
                      <Bar dataKey="assignedCount" fill="#579BFF" name="Total Assigned" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="inProgressCount" fill="#6655F5" name="In Progress" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="resolvedCount" fill="#18C9B0" name="Resolved" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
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
