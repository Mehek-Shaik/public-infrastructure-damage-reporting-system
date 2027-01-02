import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Menu, X } from "lucide-react";

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "AUTHORITY"
      ? "/authority"
      : "/citizen";

  return (
    <div className="min-h-screen flex flex-col bg-[#05091B] text-[#F8FAFC]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#05091B]/88 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <img src="/favicon.svg" alt="" className="w-8 h-8 rounded-lg shrink-0 ring-1 ring-white/15" />
            <span className="font-display text-sm sm:text-base font-bold tracking-tight">
              <span className="hidden lg:inline">Public Infrastructure Damage Reporting System</span>
              <span className="lg:hidden">Public Infrastructure Portal</span>
            </span>
          </Link>

          {/* Zone 2: 4 concise nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#AAB5C8]">
            <a
              href="/#how-it-works"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="/#categories"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="/#benefits"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Benefits
            </a>
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="text-[#579BFF] hover:text-[#18C9B0] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden md:flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? "/report-issue" : "/register")}
              className="btn-brand px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Report an Issue
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#101A30] px-4 py-4 space-y-2">
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="block py-2 px-2 rounded-lg text-sm font-medium text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5"
            >
              How It Works
            </a>
            <a
              href="/#categories"
              onClick={() => setMobileOpen(false)}
              className="block py-2 px-2 rounded-lg text-sm font-medium text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5"
            >
              Categories
            </a>
            <a
              href="/#benefits"
              onClick={() => setMobileOpen(false)}
              className="block py-2 px-2 rounded-lg text-sm font-medium text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5"
            >
              Benefits
            </a>
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-2 rounded-lg text-sm font-semibold text-[#579BFF] hover:bg-white/5"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-2 rounded-lg text-sm font-medium text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5"
              >
                Sign In
              </Link>
            )}
            <Link
              to={isAuthenticated ? "/report-issue" : "/register"}
              onClick={() => setMobileOpen(false)}
              className="btn-brand block text-center py-2.5 px-4 rounded-xl text-sm font-semibold mt-2"
            >
              Report an Issue
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#080E22]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <p className="font-display text-base font-bold text-[#F8FAFC]">
                Public Infrastructure Damage Reporting System
              </p>
              <p className="text-sm text-[#AAB5C8] max-w-md leading-relaxed">
                Connecting residents directly with municipal maintenance departments for transparent
                infrastructure damage reporting and repair tracking.
              </p>
            </div>
            <div className="space-y-2.5 text-sm">
              <p className="font-semibold text-[#F8FAFC]">Platform</p>
              <ul className="space-y-2 text-[#AAB5C8]">
                <li>
                  <a href="/#how-it-works" className="hover:text-[#F8FAFC] transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#categories" className="hover:text-[#F8FAFC] transition-colors">
                    Issue Categories
                  </a>
                </li>
                <li>
                  <a href="/#benefits" className="hover:text-[#F8FAFC] transition-colors">
                    Platform Benefits
                  </a>
                </li>
              </ul>
            </div>
            <div className="space-y-2.5 text-sm">
              <p className="font-semibold text-[#F8FAFC]">Accounts</p>
              <ul className="space-y-2 text-[#AAB5C8]">
                <li>
                  <Link to="/register" className="hover:text-[#F8FAFC] transition-colors">
                    Citizen Registration
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#F8FAFC] transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/report-issue" className="hover:text-[#F8FAFC] transition-colors">
                    Submit a Report
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#AAB5C8]">
            <p>© {new Date().getFullYear()} Public Infrastructure Damage Reporting System.</p>
            <p>Municipal Citizen Reporting Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
