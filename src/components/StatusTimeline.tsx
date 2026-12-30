import React from "react";
import { StatusHistory } from "../types";
import { StatusBadge } from "./StatusBadge";
import { Clock, ShieldCheck, UserCheck } from "lucide-react";
import { formatDate } from "../utils/format";

interface StatusTimelineProps {
  history: StatusHistory[];
}

export const StatusTimeline: React.FC<StatusTimelineProps> = ({ history }) => {
  if (!history || history.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
        No status updates recorded yet.
      </div>
    );
  }

  return (
    <ol className="space-y-0">
      {history.map((entry, idx) => {
        const isLast = idx === history.length - 1;
        const noteText = entry.note || entry.remarks || "";

        return (
          <li key={entry.id || idx} className="relative pb-6 last:pb-0">
            {!isLast && (
              <span
                className="absolute top-7 left-3.5 -ml-px h-[calc(100%-1.5rem)] w-px bg-slate-200"
                aria-hidden="true"
              />
            )}
            <div className="relative flex items-start gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 border border-slate-200 shrink-0">
                {entry.changedBy?.role === "ADMIN" ? (
                  <ShieldCheck size={14} className="text-blue-700" />
                ) : entry.changedBy?.role === "AUTHORITY" ? (
                  <UserCheck size={14} className="text-indigo-700" />
                ) : (
                  <Clock size={14} className="text-amber-700" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={entry.newStatus} size="sm" />
                    <span className="text-xs font-medium text-slate-900">
                      {entry.changedBy?.name || "System"}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {entry.changedBy?.role || "USER"}
                    </span>
                  </div>
                  <time className="text-xs text-slate-500 font-mono tabular-nums">
                    {formatDate(entry.createdAt, true)}
                  </time>
                </div>
                {noteText && (
                  <p className="text-xs text-slate-600 leading-relaxed">{noteText}</p>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
};
