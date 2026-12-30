import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CitizenLayout } from "../layouts/CitizenLayout";
import { citizenAPI } from "../services/api";
import { CitizenDashboardSummary } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { LeafletMap } from "../components/LeafletMap";
import { StatCardSkeleton, TableRowSkeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { extractApiError, formatDate, formatShortId, getCategoryLabel } from "../utils/format";
import { ArrowRight, FileText, PlusSquare } from "lucide-react";

export const CitizenDashboard: React.FC = () => {
  const [summary, setSummary] = useState<CitizenDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await citizenAPI.getDashboard();
      setSummary(res.data);
    } catch (err) {
      setError(extractApiError(err, "Unable to load your dashboard metrics."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = [
    {
      label: "Total Reports",
      value: summary?.totalReports ?? 0,
      hint: "All time submissions",
    },
    {
      label: "Submitted",
      value: summary?.submittedReports ?? 0,
      hint: "Awaiting initial triage",
    },
    {
      label: "Pending",
      value: summary?.pendingReports ?? 0,
      hint: "Under review or assigned",
    },
    {
      label: "In Progress",
      value: summary?.inProgressReports ?? 0,
      hint: "Active field work",
    },
    {
      label: "Resolved",
      value: summary?.resolvedReports ?? 0,
      hint: "Completed with proof",
    },
  ];

  const recentReports = summary?.recentReports || [];

  return (
    <CitizenLayout
      title="Dashboard"
      breadcrumb="Citizen Portal / Overview"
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
      <div className="space-y-6">
        {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

        {/* 5 KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
            : stats.map((item) => (
                <div
                  key={item.label}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-1.5"
                >
                  <p className="text-xs font-medium text-slate-500">{item.label}</p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                    {item.value}
                  </p>
                  <p className="text-xs text-slate-400">{item.hint}</p>
                </div>
              ))}
        </div>

        {/* Recent Reports Table */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Reports
              </h2>
              <p className="text-xs text-slate-500">
                Latest infrastructure issues submitted from your account
              </p>
            </div>
            <Link
              to="/citizen/my-reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {!isLoading && recentReports.length === 0 && !error ? (
            <div className="p-6">
              <EmptyState
                icon={FileText}
                title="No reports submitted yet"
                description="Spotted a pothole, broken streetlight, or water leak? Submit your first report to begin tracking municipal repairs."
                action={
                  <Link
                    to="/report-issue"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    <PlusSquare size={14} />
                    <span>Report an Issue</span>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Report</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {isLoading
                    ? Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
                    : recentReports.map((issue) => (
                        <tr key={issue.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3.5">
                            <Link
                              to={`/issues/${issue.id}`}
                              className="font-semibold text-slate-900 hover:text-blue-700 block max-w-xs truncate"
                            >
                              {getCategoryLabel(issue)}
                            </Link>
                            <span className="text-xs text-slate-500 font-mono tabular-nums">
                              {formatShortId(issue.id)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                            {issue.address}
                          </td>
                          <td className="px-4 py-3.5">
                            <PriorityBadge priority={issue.priority} size="sm" />
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={issue.status} size="sm" />
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                            {formatDate(issue.createdAt)}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Map of Reported Locations */}
        {recentReports.length > 0 && (
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Reported Locations Map
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {recentReports.length} shown
              </span>
            </div>
            <LeafletMap mode="viewer" height="320px" issues={recentReports} />
          </section>
        )}
      </div>
    </CitizenLayout>
  );
};
