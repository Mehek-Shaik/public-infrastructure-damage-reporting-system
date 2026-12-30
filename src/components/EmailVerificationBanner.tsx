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
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-amber-900">
          <Mail size={15} className="text-amber-700 shrink-0" />
          <span>
            Please verify <strong>{user.email}</strong> to submit reports, post remarks, or upload
            images.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="px-2.5 py-1 rounded-md border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer disabled:opacity-60"
          >
            {sending ? "Sending..." : "Resend link"}
          </button>
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-700 hover:bg-amber-800 text-white font-semibold cursor-pointer disabled:opacity-60"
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
              <CheckCircle2 size={13} className="text-emerald-700" />
              <span className="text-emerald-800">{notice}</span>
            </>
          ) : (
            <>
              <AlertCircle size={13} className="text-rose-700" />
              <span className="text-rose-800">{error}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
