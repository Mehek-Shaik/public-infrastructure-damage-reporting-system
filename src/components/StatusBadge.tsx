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
          style: "bg-[#579BFF]/15 text-[#8DBDFF] border-[#579BFF]/35",
          icon: Clock,
        };
      case "UNDER_REVIEW":
        return {
          label: "Under Review",
          style: "bg-[#6655F5]/18 text-[#B8B0FF] border-[#6655F5]/40",
          icon: Search,
        };
      case "ASSIGNED":
        return {
          label: "Assigned",
          style: "bg-[#18C9B0]/15 text-[#67E8D6] border-[#18C9B0]/35",
          icon: UserCheck,
        };
      case "IN_PROGRESS":
        return {
          label: "In Progress",
          style: "bg-[#F97316]/15 text-[#FDBA74] border-[#F97316]/35",
          icon: Wrench,
        };
      case "RESOLVED":
        return {
          label: "Resolved",
          style: "bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/35",
          icon: CheckCircle2,
        };
      case "REJECTED":
        return {
          label: "Rejected",
          style: "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35",
          icon: XCircle,
        };
      default:
        return {
          label: st,
          style: "bg-white/10 text-[#AAB5C8] border-white/15",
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
