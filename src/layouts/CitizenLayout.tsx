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
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 whitespace-nowrap ${
      isActive
        ? "nav-active-pill text-[#F8FAFC]"
        : "border border-transparent text-[#AAB5C8] hover:bg-white/5 hover:text-[#F8FAFC]"
    }`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#080F24]">
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between shrink-0">
        <Link to="/" className="flex items-center gap-2.5 text-[#F8FAFC]">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand text-white flex items-center justify-center shrink-0 shadow-[0_6px_16px_-6px_rgba(102,85,245,0.65)]">
            <Building2 size={17} />
          </div>
          <div className="leading-tight min-w-0">
            <span className="font-display text-sm font-bold tracking-tight block whitespace-nowrap text-[#F8FAFC]">
              Public Infrastructure
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#18C9B0] block">
              Citizen Portal
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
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
          <div className="pt-4 mt-4 border-t border-white/10">
            <Link
              to="/admin"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#A59BFF] hover:bg-white/5 hover:text-[#F8FAFC] transition-colors"
            >
              <span>Switch to Admin Portal</span>
            </Link>
          </div>
        )}
        {user?.role === "AUTHORITY" && (
          <div className="pt-4 mt-4 border-t border-white/10">
            <Link
              to="/authority"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#579BFF] hover:bg-white/5 hover:text-[#F8FAFC] transition-colors"
            >
              <span>Switch to Authority Queue</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3 shrink-0 bg-[#070D20]">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#F8FAFC] truncate">{user?.name || "Citizen"}</p>
          <p className="text-xs text-[#AAB5C8] truncate">
            {user?.email || ""} · {user?.role || "CITIZEN"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-white/15 bg-[#101A30] text-[#F8FAFC] hover:bg-[#192848] hover:border-white/25 text-xs font-semibold transition-colors cursor-pointer"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#05091B] text-[#F8FAFC] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-white/10 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#05091B]/75 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl border-r border-white/10 z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#05091B]/88 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer shrink-0"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#AAB5C8] truncate">
                {breadcrumb || `Citizen Portal / ${title}`}
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] truncate leading-tight">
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
