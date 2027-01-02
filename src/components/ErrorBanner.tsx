import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  title = "Unable to complete request",
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/12 px-4 py-3.5 text-[#FECACA]"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle size={18} className="text-[#FCA5A5] shrink-0 mt-0.5" />
      <div className="text-xs leading-relaxed">
        <p className="font-semibold text-[#FEE2E2]">{title}</p>
        <p className="text-[#FCA5A5]">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101A30] border border-[#EF4444]/40 text-[#FECACA] hover:bg-[#EF4444]/20 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        <RefreshCw size={13} />
        <span>Retry</span>
      </button>
    )}
  </div>
);
