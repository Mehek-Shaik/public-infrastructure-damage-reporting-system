import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Menu, X, LogOut, User } from "lucide-react";

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Public Infrastructure Portal
        </Link>

        {isAuthenticated && user && (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {user.role === "ADMIN" && (
              <>
                <Link to="/admin" className="hover:text-slate-900 whitespace-nowrap shrink-0">
                  Overview
                </Link>
                <Link to="/admin/issues" className="hover:text-slate-900 whitespace-nowrap shrink-0">
                  Issues
                </Link>
                <Link
                  to="/admin/authorities"
                  className="hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Authorities
                </Link>
                <Link
                  to="/admin/categories"
                  className="hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Categories
                </Link>
                <Link to="/admin/users" className="hover:text-slate-900 whitespace-nowrap shrink-0">
                  Users
                </Link>
              </>
            )}
            {user.role === "AUTHORITY" && (
              <>
                <Link to="/authority" className="hover:text-slate-900 whitespace-nowrap shrink-0">
                  Dashboard
                </Link>
                <Link
                  to="/authority/issues"
                  className="hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Assigned Issues
                </Link>
                <Link to="/profile" className="hover:text-slate-900 whitespace-nowrap shrink-0">
                  Profile
                </Link>
              </>
            )}
          </nav>
        )}

        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium whitespace-nowrap shrink-0"
            >
              <User size={14} />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle menu"
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && isAuthenticated && user && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 text-sm">
          {user.role === "ADMIN" && (
            <>
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Overview
              </Link>
              <Link to="/admin/issues" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Issues
              </Link>
              <Link to="/admin/authorities" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Authorities
              </Link>
              <Link to="/admin/categories" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Categories
              </Link>
              <Link to="/admin/users" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Users
              </Link>
              <Link to="/admin/audit-logs" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Audit Logs
              </Link>
            </>
          )}
          {user.role === "AUTHORITY" && (
            <>
              <Link to="/authority" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Dashboard
              </Link>
              <Link to="/authority/issues" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Assigned Issues
              </Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="block py-2 text-slate-700">
                Profile
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-left py-2 text-rose-700 font-medium cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
};
