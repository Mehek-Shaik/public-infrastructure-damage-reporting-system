import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { adminAPI } from "../api/client";
import { AuditLog } from "../types";
import { extractApiError, formatShortId } from "../utils/format";
import {
  Search,
  Clock,
  User,
  Shield,
  HardHat,
  ArrowRight,
  RotateCcw,
  Calendar,
  AlertCircle,
} from "lucide-react";

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminAPI.getAuditLogs();
      setLogs(res.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load audit logs."));
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = logs.filter((log) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      log.details.toLowerCase().includes(q) ||
      log.userName.toLowerCase().includes(q) ||
      (log.issueTitle || "").toLowerCase().includes(q) ||
      (log.issueId || "").toLowerCase().includes(q);
    const matchesAction = actionFilter === "ALL" || log.action.includes(actionFilter);
    const tsMs = new Date(log.timestamp).getTime();
    const matchesFrom = !dateFrom || tsMs >= new Date(dateFrom).getTime();
    const matchesTo = !dateTo || tsMs <= new Date(dateTo).getTime() + 24 * 60 * 60 * 1000 - 1;
    return matchesSearch && matchesAction && matchesFrom && matchesTo;
  });

  const getActionBadge = (action: string) => {
    if (action.includes("STATUS")) {
      return (
        <span className="bg-[#579BFF]/15 text-[#8DBDFF] border border-[#579BFF]/35 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
          Status Change
        </span>
      );
    }
    if (action.includes("ASSIGN")) {
      return (
        <span className="bg-[#18C9B0]/15 text-[#67E8D6] border border-[#18C9B0]/35 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
          Assignment
        </span>
      );
    }
    if (action.includes("PRIORITY")) {
      return (
        <span className="bg-[#F97316]/15 text-[#FDBA74] border border-[#F97316]/35 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
          Priority Change
        </span>
      );
    }
    if (action.includes("CATEGORY")) {
      return (
        <span className="bg-[#6655F5]/15 text-[#C4BDFF] border border-[#6655F5]/35 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
          Category Mgmt
        </span>
      );
    }
    if (action.includes("AUTHORITY") || action.includes("USER")) {
      return (
        <span className="bg-[#22C55E]/15 text-[#86EFAC] border border-[#22C55E]/35 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
          Account Mgmt
        </span>
      );
    }
    return (
      <span className="bg-white/10 text-[#F8FAFC] border border-white/15 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
        {action.replace(/_/g, " ")}
      </span>
    );
  };

  const formatTimestamp = (ts: string) => {
    try {
      return new Date(ts).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return ts;
    }
  };

  const hasFilters = Boolean(searchQuery || actionFilter !== "ALL" || dateFrom || dateTo);

  return (
    <AdminLayout
      title="Audit Logs"
      breadcrumb="Admin Console / Audit Logs"
      actions={
        <button
          type="button"
          onClick={loadLogs}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[#F8FAFC] text-xs font-semibold cursor-pointer transition-colors"
        >
          <RotateCcw size={13} />
          <span>Refresh</span>
        </button>
      }
    >
      <div className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="surface-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-2.5 text-[#AAB5C8]/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actor, report ID, or details..."
              className="input-midnight w-full pl-9 pr-3 py-2 text-xs rounded-xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="input-midnight text-xs rounded-xl px-3 py-2 font-medium"
            >
              <option value="ALL">All Actions ({logs.length})</option>
              <option value="STATUS">Status Changes</option>
              <option value="ASSIGN">Assignments</option>
              <option value="PRIORITY">Priority Changes</option>
              <option value="CATEGORY">Category Mgmt</option>
              <option value="AUTHORITY">Authority Mgmt</option>
              <option value="USER">User Accounts</option>
            </select>

            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-[#AAB5C8]/70" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Filter from date"
                className="input-midnight rounded-xl px-2 py-1.5 text-xs"
              />
              <span className="text-[#AAB5C8]/70">–</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Filter to date"
                className="input-midnight rounded-xl px-2 py-1.5 text-xs"
              />
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActionFilter("ALL");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/15 hover:bg-white/10 text-[#F8FAFC] font-medium cursor-pointer transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Audit List */}
        <div className="surface-card overflow-hidden">
          {isLoading ? (
            <div className="py-16 text-center text-[#AAB5C8] text-xs">Loading audit records...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-[#AAB5C8] text-xs">
              No audit records found matching your filters.
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {filtered.map((log) => (
                <div key={log.id} className="p-4 sm:p-5 hover:bg-white/[0.03] transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {getActionBadge(log.action)}
                      <span className="text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5">
                        {log.userRole === "ADMIN" ? (
                          <Shield size={13} className="text-[#A59BFF]" />
                        ) : log.userRole === "AUTHORITY" ? (
                          <HardHat size={13} className="text-[#579BFF]" />
                        ) : (
                          <User size={13} className="text-[#18C9B0]" />
                        )}
                        <span>{log.userName}</span>
                        <span className="text-[11px] font-normal text-[#AAB5C8]">
                          ({log.userRole})
                        </span>
                      </span>
                    </div>

                    <span className="font-mono text-[11px] text-[#AAB5C8]/80 flex items-center gap-1">
                      <Clock size={12} />
                      <span>{formatTimestamp(log.timestamp)}</span>
                    </span>
                  </div>

                  <p className="text-xs text-[#AAB5C8] leading-relaxed mb-1.5">{log.details}</p>

                  {log.issueId && (
                    <Link
                      to={`/issues/${log.issueId}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8DBDFF] hover:text-[#67E8D6] bg-[#579BFF]/15 border border-[#579BFF]/25 px-2 py-0.5 rounded transition-colors"
                    >
                      <span>
                        #{formatShortId(log.issueId)}
                        {log.issueTitle ? ` · ${log.issueTitle}` : ""}
                      </span>
                      <ArrowRight size={11} />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
