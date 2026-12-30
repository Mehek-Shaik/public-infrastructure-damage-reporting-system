import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CitizenLayout } from "../layouts/CitizenLayout";
import { issueAPI } from "../services/api";
import { Issue } from "../types";
import { STATUS_FLOW, STATUS_LABELS } from "../utils/constants";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { EmptyState } from "../components/EmptyState";
import { CardSkeleton } from "../components/Skeleton";
import { extractApiError, formatDate, formatShortId, getCategoryLabel } from "../utils/format";
import { ArrowRight, Check, Route, PlusSquare, XCircle } from "lucide-react";

export const ReportTrackingPage: React.FC = () => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await issueAPI.getMyIssues({ limit: 30 });
      setIssues(res.data || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load report tracking status."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  return (
    <CitizenLayout
      title="Track Reports"
      breadcrumb="Citizen Portal / Track Reports"
      actions={
        <Link
          to="/report-issue"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <PlusSquare size={15} />
          <span>Report Issue</span>
        </Link>
      }
    >
      <div className="space-y-5">
        {error && <ErrorBanner message={error} onRetry={loadReports} />}

        {isLoading ? (
          <div className="space-y-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : issues.length === 0 && !error ? (
          <EmptyState
            icon={Route}
            title="Nothing to track yet"
            description="Once you submit a report, you can follow every stage of inspection, assignment, and resolution here."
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
        ) : (
          <div className="space-y-4">
            {issues.map((issue) => {
              const isRejected = issue.status === "REJECTED";
              const activeIndex = STATUS_FLOW.indexOf(issue.status);

              return (
                <article
                  key={issue.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">{formatShortId(issue.id)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Submitted {formatDate(issue.createdAt)}</span>
                      </div>
                      <h2 className="font-display text-base font-semibold text-slate-900 truncate">
                        {getCategoryLabel(issue)} — {issue.address}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={issue.status} size="sm" />
                      <Link
                        to={`/issues/${issue.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
                      >
                        <span>Full Timeline</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>

                  {isRejected ? (
                    <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                      <XCircle size={15} className="shrink-0" />
                      <span>
                        This report was closed as rejected. Open the full timeline to review the
                        decision note.
                      </span>
                    </div>
                  ) : (
                    <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      {STATUS_FLOW.map((step, idx) => {
                        const completed = idx < activeIndex || issue.status === "RESOLVED";
                        const current = idx === activeIndex && issue.status !== "RESOLVED";

                        return (
                          <li key={step} className="flex sm:flex-col items-center sm:items-start gap-2.5">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border ${
                                completed
                                  ? "bg-emerald-600 border-emerald-600 text-white"
                                  : current
                                  ? "bg-blue-700 border-blue-700 text-white"
                                  : "bg-white border-slate-300 text-slate-400"
                              }`}
                            >
                              {completed ? <Check size={13} /> : idx + 1}
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-medium ${
                                  completed || current ? "text-slate-900" : "text-slate-400"
                                }`}
                              >
                                {STATUS_LABELS[step]}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {issue.status === "RESOLVED" && issue.resolutionDescription && (
                    <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Resolution note: </span>
                      <span>{issue.resolutionDescription}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </CitizenLayout>
  );
};
