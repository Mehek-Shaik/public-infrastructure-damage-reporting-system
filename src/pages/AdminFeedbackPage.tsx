import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { feedbackAPI } from "../api/client";
import { FeedbackItem } from "../types";
import { extractApiError, formatDate, formatShortId } from "../utils/format";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Star, MessageSquareHeart, AlertCircle, RefreshCw, ArrowRight } from "lucide-react";

export const AdminFeedbackPage: React.FC = () => {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [ratingCounts, setRatingCounts] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeedback = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await feedbackAPI.getAllFeedback();
      setItems(res.items);
      setAverageRating(res.averageRating);
      setTotalCount(res.totalCount);
      setRatingCounts(res.ratingCounts);
    } catch (err) {
      setError(extractApiError(err, "Failed to load citizen feedback."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const distributionData = [5, 4, 3, 2, 1].map((stars) => ({
    label: `${stars} ★`,
    count: ratingCounts[stars] || 0,
  }));

  return (
    <AdminLayout
      title="Citizen Feedback"
      breadcrumb="Admin Console / Feedback"
      actions={
        <button
          type="button"
          onClick={loadFeedback}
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="surface-card p-6 flex flex-col justify-center space-y-2">
            <p className="text-xs font-semibold text-[#AAB5C8] uppercase tracking-wide">
              Average Satisfaction
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-4xl font-bold text-[#F8FAFC] tabular-nums">
                {totalCount > 0 ? averageRating.toFixed(1) : "—"}
              </p>
              <span className="text-sm text-[#AAB5C8]/80">/ 5.0</span>
            </div>
            <div className="flex items-center gap-1 pt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={18}
                  className={
                    totalCount > 0 && star <= Math.round(averageRating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-white/20"
                  }
                />
              ))}
            </div>
            <p className="text-xs text-[#AAB5C8] pt-1">
              {totalCount} verified feedback submission{totalCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="surface-card p-5 lg:col-span-2 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">Rating Distribution</h2>
            <div className="h-44 w-full">
              {totalCount > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distributionData} layout="vertical" margin={{ left: 0, right: 16 }}>
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: "#AAB5C8" }}
                      axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#AAB5C8" }}
                      axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
                      tickLine={false}
                      width={40}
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
                    <Bar dataKey="count" fill="#F59E0B" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#AAB5C8]/70">
                  No citizen ratings submitted yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 bg-[#0B1326] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <MessageSquareHeart size={16} className="text-[#18C9B0]" />
              <span>Submitted Feedback</span>
            </h2>
            <span className="text-xs text-[#AAB5C8]">{totalCount} entries</span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-[#AAB5C8]">Loading feedback...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#AAB5C8]">
              Citizens can submit one rating per resolved report. Submissions will appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {items.map((item) => (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-white/[0.03] transition-colors">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#F8FAFC]">{item.citizenName}</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            className={s <= item.rating ? "fill-amber-400 text-amber-400" : "text-white/20"}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-mono text-[#AAB5C8]/80">
                        {formatDate(item.createdAt, true)}
                      </span>
                    </div>
                    <p className="text-xs text-[#AAB5C8] leading-relaxed">
                      {item.comment ? item.comment : "No written comment provided."}
                    </p>
                  </div>

                  <Link
                    to={`/issues/${item.reportId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors shrink-0"
                  >
                    <span>Report #{formatShortId(item.reportId)}</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
