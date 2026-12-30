import React from "react";
import { Priority } from "../types";
import { AlertCircle, AlertTriangle, ArrowDown, Flame } from "lucide-react";

interface PriorityBadgeProps {
  priority: Priority;
  size?: "sm" | "md";
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, size = "md" }) => {
  const getConfig = (p: Priority) => {
    switch (p) {
      case "LOW":
        return {
          label: "Low",
          style: "bg-slate-100 text-slate-700 border-slate-200",
          icon: ArrowDown,
        };
      case "MEDIUM":
        return {
          label: "Medium",
          style: "bg-sky-50 text-sky-800 border-sky-200",
          icon: AlertCircle,
        };
      case "HIGH":
        return {
          label: "High",
          style: "bg-amber-50 text-amber-800 border-amber-200",
          icon: AlertTriangle,
        };
      case "CRITICAL":
        return {
          label: "Critical",
          style: "bg-rose-50 text-rose-800 border-rose-200",
          icon: Flame,
        };
      default:
        return {
          label: p,
          style: "bg-slate-100 text-slate-700 border-slate-200",
          icon: AlertCircle,
        };
    }
  };

  const config = getConfig(priority);
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border whitespace-nowrap ${
        size === "sm" ? "text-xs px-2 py-0.5 gap-1" : "text-xs px-2.5 py-0.5 gap-1.5"
      } ${config.style}`}
    >
      <Icon size={12} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
};
