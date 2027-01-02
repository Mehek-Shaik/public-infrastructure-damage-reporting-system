import React from "react";

export const SkeletonLine: React.FC<{ className?: string }> = ({ className = "h-4 w-full" }) => (
  <div className={`bg-white/10 animate-pulse rounded ${className}`} aria-hidden="true" />
);

export const StatCardSkeleton: React.FC = () => (
  <div className="bg-[#101A30] p-5 rounded-xl border border-white/10 space-y-3">
    <SkeletonLine className="h-3 w-24" />
    <SkeletonLine className="h-7 w-16" />
    <SkeletonLine className="h-3 w-32" />
  </div>
);

export const TableRowSkeleton: React.FC<{ cols?: number }> = ({ cols = 5 }) => (
  <tr className="border-b border-white/5">
    {Array.from({ length: cols }).map((_, idx) => (
      <td key={idx} className="px-4 py-3.5">
        <SkeletonLine className="h-4 w-3/4" />
      </td>
    ))}
  </tr>
);

export const CardSkeleton: React.FC = () => (
  <div className="bg-[#101A30] rounded-xl border border-white/10 p-5 space-y-3">
    <SkeletonLine className="h-3 w-28" />
    <SkeletonLine className="h-5 w-4/5" />
    <SkeletonLine className="h-3.5 w-full" />
    <SkeletonLine className="h-3.5 w-2/3" />
  </div>
);
