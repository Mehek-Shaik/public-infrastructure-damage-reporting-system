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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0"
          >
            <img src="/favicon.svg" alt="" className="w-7 h-7 rounded-md shrink-0" />
            <span className="font-display text-sm sm:text-base font-bold tracking-tight">
              <span className="hidden lg:inline">Public Infrastructure Damage Reporting System</span>
              <span className="lg:hidden">Public Infrastructure Portal</span>
            </span>
          </Link>

          {/* Zone 2: 4 concise nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="/#how-it-works"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="/#categories"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="/#benefits"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Benefits
            </a>
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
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
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? "Report an Issue" : "Report an Issue"}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              How It Works
            </a>
            <a
              href="/#categories"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Categories
            </a>
            <a
              href="/#benefits"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Benefits
            </a>
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                Sign In
              </Link>
            )}
            <Link
              to={isAuthenticated ? "/report-issue" : "/register"}
              onClick={() => setMobileOpen(false)}
              className="block text-center py-2.5 px-4 rounded-lg bg-blue-700 text-white text-sm font-medium"
            >
              Report an Issue
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <p className="font-display text-base font-bold text-slate-900">
                Public Infrastructure Damage Reporting System
              </p>
              <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                Connecting residents directly with municipal maintenance departments for transparent
                infrastructure damage reporting and repair tracking.
              </p>
            </div>
            <div className="space-y-2.5 text-sm">
              <p className="font-semibold text-slate-900">Platform</p>
              <ul className="space-y-2 text-slate-600">
                <li>
                  <a href="/#how-it-works" className="hover:text-slate-900">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#categories" className="hover:text-slate-900">
                    Issue Categories
                  </a>
                </li>
                <li>
                  <a href="/#benefits" className="hover:text-slate-900">
                    Platform Benefits
                  </a>
                </li>
              </ul>
            </div>
            <div className="space-y-2.5 text-sm">
              <p className="font-semibold text-slate-900">Accounts</p>
              <ul className="space-y-2 text-slate-600">
                <li>
                  <Link to="/register" className="hover:text-slate-900">
                    Citizen Registration
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-slate-900">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/report-issue" className="hover:text-slate-900">
                    Submit a Report
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} Public Infrastructure Damage Reporting System.</p>
            <p>Municipal Citizen Reporting Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
