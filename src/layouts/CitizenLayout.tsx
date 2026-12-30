import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  PlusSquare,
  FileText,
  Route,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Building2,
} from "lucide-react";

interface CitizenLayoutProps {
  title: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: "Dashboard", to: "/citizen", icon: LayoutDashboard, end: true },
  { label: "Report an Issue", to: "/report-issue", icon: PlusSquare, end: false },
  { label: "My Reports", to: "/citizen/my-reports", icon: FileText, end: false },
  { label: "Track Reports", to: "/citizen/tracking", icon: Route, end: false },
  { label: "Notifications", to: "/citizen/notifications", icon: Bell, end: false },
  { label: "Profile", to: "/profile", icon: User, end: false },
];

export const CitizenLayout: React.FC<CitizenLayoutProps> = ({
  title,
  breadcrumb,
  actions,
  children,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? "bg-blue-50 text-blue-800"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
        <Link to="/" className="flex items-center gap-2.5 text-slate-900">
          <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <Building2 size={18} />
          </div>
          <div className="leading-tight min-w-0">
            <span className="font-display text-sm font-bold tracking-tight block whitespace-nowrap">
              Public Infrastructure
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-700 block">
              Citizen Portal
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label="Citizen navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={navLinkClass}
          >
            <Icon size={17} className="shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}

        {user?.role === "ADMIN" && (
          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              to="/admin"
              className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <span>Switch to Admin Portal</span>
            </Link>
          </div>
        )}
        {user?.role === "AUTHORITY" && (
          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              to="/authority"
              className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <span>Switch to Authority Queue</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">{user?.name || "Citizen"}</p>
          <p className="text-xs text-slate-500 truncate">
            {user?.email || ""} · {user?.role || "CITIZEN"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-slate-200 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl border-r border-slate-200 z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                {breadcrumb || `Citizen Portal / ${title}`}
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {title}
              </h1>
            </div>
          </div>

          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
