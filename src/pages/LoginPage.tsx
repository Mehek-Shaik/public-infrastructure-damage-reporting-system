import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PublicLayout } from "../layouts/PublicLayout";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../utils/format";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail } from "lucide-react";

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const LoginPage: React.FC = () => {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectAfterLogin = (role: string) => {
    if (from && !from.startsWith("/login") && !from.startsWith("/register")) {
      navigate(from, { replace: true });
      return;
    }
    if (role === "ADMIN") navigate("/admin", { replace: true });
    else if (role === "AUTHORITY") navigate("/authority", { replace: true });
    else navigate("/citizen", { replace: true });
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      redirectAfterLogin(user.role);
    } catch (err) {
      setError(extractApiError(err, "Google sign-in failed. Please try again."));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const user = await login(email.trim(), password);
      redirectAfterLogin(user.role);
    } catch (err) {
      setError(extractApiError(err, "Invalid email or password."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[320px] w-[480px] rounded-full bg-[#6655F5]/16 blur-[120px]"
        />
        <div className="relative max-w-md mx-auto px-4 py-14 sm:py-20">
          <div className="surface-card p-7 sm:p-8 space-y-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC] tracking-tight">
                Sign in to your account
              </h1>
              <p className="text-sm text-[#AAB5C8]">
                Access your citizen reports, tracking timeline, or assigned staff workspace.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 text-xs text-rose-200 bg-rose-500/12 border border-rose-500/30 rounded-xl"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading || isLoading}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-white/15 bg-[#0B1326] hover:bg-[#162340] hover:border-[#579BFF]/40 text-[#F8FAFC] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isGoogleLoading ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon />}
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <span className="border-t border-white/10 w-full" />
              <span className="bg-[#101A30] px-3 text-[11px] font-medium text-[#AAB5C8] uppercase tracking-wider shrink-0">
                Or email
              </span>
              <span className="border-t border-white/10 w-full" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-semibold text-[#F8FAFC]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-3 text-[#6b7b96]" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-midnight w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#F8FAFC]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-3 text-[#6b7b96]" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-midnight w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl"
                  />
                </div>
              </div>

              <button
                type="submit"
                id="btn-submit-login"
                disabled={isLoading || isGoogleLoading}
                className="btn-brand w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <p className="pt-4 border-t border-white/10 text-center text-xs text-[#AAB5C8]">
              New resident?{" "}
              <Link to="/register" className="font-semibold text-[#579BFF] hover:text-[#18C9B0] transition-colors">
                Create a citizen account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
