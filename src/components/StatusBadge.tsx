import React from "react";
import { IssueStatus } from "../types";
import {
  Clock,
  Search,
  UserCheck,
  Wrench,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface StatusBadgeProps {
  status: IssueStatus;
  size?: "sm" | "md" | "lg";
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = "md" }) => {
  const getConfig = (st: IssueStatus) => {
    switch (st) {
      case "SUBMITTED":
        return {
          label: "Submitted",
          style: "bg-amber-50 text-amber-800 border-amber-200",
          icon: Clock,
        };
      case "UNDER_REVIEW":
        return {
          label: "Under Review",
          style: "bg-violet-50 text-violet-800 border-violet-200",
          icon: Search,
        };
      case "ASSIGNED":
        return {
          label: "Assigned",
          style: "bg-blue-50 text-blue-800 border-blue-200",
          icon: UserCheck,
        };
      case "IN_PROGRESS":
        return {
          label: "In Progress",
          style: "bg-indigo-50 text-indigo-800 border-indigo-200",
          icon: Wrench,
        };
      case "RESOLVED":
        return {
          label: "Resolved",
          style: "bg-emerald-50 text-emerald-800 border-emerald-200",
          icon: CheckCircle2,
        };
      case "REJECTED":
        return {
          label: "Rejected",
          style: "bg-rose-50 text-rose-800 border-rose-200",
          icon: XCircle,
        };
      default:
        return {
          label: st,
          style: "bg-slate-100 text-slate-700 border-slate-200",
          icon: Clock,
        };
    }
  };

  const config = getConfig(status);
  const Icon = config.icon;
  const sizeClass =
    size === "sm"
      ? "text-xs px-2 py-0.5 gap-1"
      : size === "lg"
      ? "text-sm px-3 py-1 gap-1.5"
      : "text-xs px-2.5 py-0.5 gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border whitespace-nowrap ${config.style} ${sizeClass}`}
    >
      <Icon size={size === "lg" ? 14 : 12} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
};
