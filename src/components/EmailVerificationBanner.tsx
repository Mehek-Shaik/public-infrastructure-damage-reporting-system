import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../utils/format";
import { AlertCircle, CheckCircle2, Mail, RefreshCw } from "lucide-react";

export const EmailVerificationBanner: React.FC = () => {
  const { user, isAuthenticated, emailVerified, resendVerificationEmail, refreshAuth } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated || !user || emailVerified) return null;

  const handleResend = async () => {
    setSending(true);
    setNotice(null);
    setError(null);
    try {
      await resendVerificationEmail();
      setNotice("Verification email sent. Please check your inbox and spam folder.");
    } catch (err) {
      setError(extractApiError(err, "Could not send verification email."));
    } finally {
      setSending(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    setNotice(null);
    setError(null);
    try {
      await refreshAuth();
    } catch (err) {
      setError(extractApiError(err, "Could not refresh verification status."));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="bg-[#F97316]/12 border-b border-[#F97316]/30 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#FED7AA]">
          <Mail size={15} className="text-[#FB923C] shrink-0" />
          <span>
            Please verify <strong className="text-[#F8FAFC]">{user.email}</strong> to submit reports, post remarks, or upload
            images.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="px-2.5 py-1 rounded-md border border-[#F97316]/40 bg-[#101A30] hover:bg-[#162340] text-[#FED7AA] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
          >
            {sending ? "Sending..." : "Resend link"}
          </button>
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F97316] hover:bg-orange-500 text-white font-semibold cursor-pointer disabled:opacity-60 transition-colors"
          >
            <RefreshCw size={12} className={checking ? "animate-spin" : ""} />
            <span>I verified</span>
          </button>
        </div>
      </div>
      {(notice || error) && (
        <div className="max-w-7xl mx-auto mt-1.5 flex items-center gap-1.5 text-[11px]">
          {notice ? (
            <>
              <CheckCircle2 size={13} className="text-[#86EFAC]" />
              <span className="text-[#86EFAC]">{notice}</span>
            </>
          ) : (
            <>
              <AlertCircle size={13} className="text-[#FCA5A5]" />
              <span className="text-[#FCA5A5]">{error}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
