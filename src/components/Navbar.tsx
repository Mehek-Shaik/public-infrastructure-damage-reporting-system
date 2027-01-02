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
    <header className="sticky top-0 z-40 bg-[#05091B]/88 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="font-display text-base font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 hover:text-white transition-colors"
        >
          Public Infrastructure Portal
        </Link>

        {isAuthenticated && user && (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#AAB5C8]">
            {user.role === "ADMIN" && (
              <>
                <Link to="/admin" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                  Overview
                </Link>
                <Link to="/admin/issues" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                  Issues
                </Link>
                <Link
                  to="/admin/authorities"
                  className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                >
                  Authorities
                </Link>
                <Link
                  to="/admin/categories"
                  className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                >
                  Categories
                </Link>
                <Link to="/admin/users" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                  Users
                </Link>
              </>
            )}
            {user.role === "AUTHORITY" && (
              <>
                <Link to="/authority" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                  Dashboard
                </Link>
                <Link
                  to="/authority/issues"
                  className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                >
                  Assigned Issues
                </Link>
                <Link to="/profile" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101A30] border border-white/10 text-xs font-semibold text-[#F8FAFC] hover:bg-[#162340] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-brand text-sm font-medium whitespace-nowrap shrink-0"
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
          className="md:hidden p-2 rounded-lg text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 transition-colors cursor-pointer"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && isAuthenticated && user && (
        <div className="md:hidden border-t border-white/10 bg-[#080F24] px-4 py-4 space-y-2 text-sm">
          {user.role === "ADMIN" && (
            <>
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Overview
              </Link>
              <Link to="/admin/issues" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Issues
              </Link>
              <Link to="/admin/authorities" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Authorities
              </Link>
              <Link to="/admin/categories" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Categories
              </Link>
              <Link to="/admin/users" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Users
              </Link>
              <Link to="/admin/audit-logs" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Audit Logs
              </Link>
            </>
          )}
          {user.role === "AUTHORITY" && (
            <>
              <Link to="/authority" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Dashboard
              </Link>
              <Link to="/authority/issues" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Assigned Issues
              </Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="block py-2 text-[#AAB5C8] hover:text-[#F8FAFC]">
                Profile
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-left py-2 text-[#FCA5A5] hover:text-red-300 font-medium cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
};
