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
          style: "bg-white/10 text-[#AAB5C8] border-white/15",
          icon: ArrowDown,
        };
      case "MEDIUM":
        return {
          label: "Medium",
          style: "bg-[#579BFF]/15 text-[#8DBDFF] border-[#579BFF]/35",
          icon: AlertCircle,
        };
      case "HIGH":
        return {
          label: "High",
          style: "bg-[#F97316]/15 text-[#FDBA74] border-[#F97316]/35",
          icon: AlertTriangle,
        };
      case "CRITICAL":
        return {
          label: "Critical",
          style: "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35",
          icon: Flame,
        };
      default:
        return {
          label: p,
          style: "bg-white/10 text-[#AAB5C8] border-white/15",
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
