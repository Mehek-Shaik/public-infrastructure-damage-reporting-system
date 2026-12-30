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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col justify-center space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Average Satisfaction
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-4xl font-bold text-slate-900">
                {totalCount > 0 ? averageRating.toFixed(1) : "—"}
              </p>
              <span className="text-sm text-slate-400">/ 5.0</span>
            </div>
            <div className="flex items-center gap-1 pt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={18}
                  className={
                    totalCount > 0 && star <= Math.round(averageRating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-200"
                  }
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 pt-1">
              {totalCount} verified feedback submission{totalCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 lg:col-span-2 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Rating Distribution</h2>
            <div className="h-44 w-full">
              {totalCount > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distributionData} layout="vertical" margin={{ left: 0, right: 16 }}>
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                    <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: "#334155" }} width={40} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f59e0b" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No citizen ratings submitted yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquareHeart size={16} className="text-blue-700" />
              <span>Submitted Feedback</span>
            </h2>
            <span className="text-xs text-slate-400">{totalCount} entries</span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading feedback...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Citizens can submit one rating per resolved report. Submissions will appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{item.citizenName}</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            className={s <= item.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {formatDate(item.createdAt, true)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.comment ? item.comment : "No written comment provided."}
                    </p>
                  </div>

                  <Link
                    to={`/issues/${item.reportId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline shrink-0"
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
