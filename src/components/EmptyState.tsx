import React from "react";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
}) => (
  <div className="bg-[#101A30] rounded-xl border border-dashed border-white/15 px-6 py-12 text-center space-y-3">
    <div className="w-11 h-11 rounded-lg bg-[#6655F5]/15 border border-[#6655F5]/25 text-[#A59BFF] flex items-center justify-center mx-auto">
      <Icon size={20} />
    </div>
    <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
    <p className="text-xs text-[#AAB5C8] max-w-sm mx-auto leading-relaxed">{description}</p>
    {action && <div className="pt-2">{action}</div>}
  </div>
);
