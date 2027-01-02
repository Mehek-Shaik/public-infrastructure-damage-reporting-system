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
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg btn-brand text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg btn-brand text-xs font-semibold"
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
                  className="surface-card surface-card-hover rounded-xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAB5C8]">
                        <span className="font-mono tabular-nums">{formatShortId(issue.id)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Submitted {formatDate(issue.createdAt)}</span>
                      </div>
                      <h2 className="font-display text-base font-semibold text-[#F8FAFC] truncate">
                        {getCategoryLabel(issue)} — {issue.address}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={issue.status} size="sm" />
                      <Link
                        to={`/issues/${issue.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors whitespace-nowrap"
                      >
                        <span>Full Timeline</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>

                  {isRejected ? (
                    <div className="flex items-center gap-2 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/12 px-4 py-3 text-xs text-[#FCA5A5]">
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
                                  ? "bg-[#22C55E] border-[#22C55E] text-[#05091B]"
                                  : current
                                  ? "bg-gradient-brand border-transparent text-white shadow-sm shadow-[#6655F5]/40"
                                  : "bg-[#0B1326] border-white/15 text-[#AAB5C8]/60"
                              }`}
                            >
                              {completed ? <Check size={13} /> : idx + 1}
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-medium ${
                                  completed || current ? "text-[#F8FAFC]" : "text-[#AAB5C8]/60"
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
                    <div className="pt-3 border-t border-white/10 text-xs text-[#AAB5C8]">
                      <span className="font-semibold text-[#86EFAC]">Resolution note: </span>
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
