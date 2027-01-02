import React, { useState, useEffect } from "react";
import { Modal } from "./Modal";
import { issueAPI } from "../api/client";
import { Priority } from "../types";
import { PriorityBadge } from "./PriorityBadge";
import { extractApiError } from "../utils/format";
import { AlertTriangle, CheckCircle, Loader2, AlertCircle } from "lucide-react";

interface PriorityModalProps {
  isOpen: boolean;
  onClose: () => void;
  issueId: string;
  currentPriority: Priority;
  issueTitle: string;
  onSuccess: () => void;
}

export const PriorityModal: React.FC<PriorityModalProps> = ({
  isOpen,
  onClose,
  issueId,
  currentPriority,
  issueTitle,
  onSuccess,
}) => {
  const [priority, setPriority] = useState<Priority>(currentPriority);
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPriority(currentPriority);
      setRemarks("");
      setError(null);
    }
  }, [isOpen, currentPriority]);

  const priorities: { value: Priority; label: string; desc: string; color: string }[] = [
    {
      value: "LOW",
      label: "Low Priority",
      desc: "Minor cosmetic or non-hazardous wear. Scheduled during routine maintenance.",
      color: "border-emerald-200 bg-emerald-50/50",
    },
    {
      value: "MEDIUM",
      label: "Medium Priority",
      desc: "Standard wear or damage causing pedestrian or vehicular inconvenience.",
      color: "border-blue-200 bg-blue-50/50",
    },
    {
      value: "HIGH",
      label: "High Priority",
      desc: "Significant safety hazard requiring inspection within 24 hours.",
      color: "border-orange-200 bg-orange-50/50",
    },
    {
      value: "CRITICAL",
      label: "Critical / Emergency",
      desc: "Imminent danger to public life, collapse, high-pressure flooding, or gas leak.",
      color: "border-rose-200 bg-rose-50/50",
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (priority === currentPriority) {
      setError("Please select a different priority level");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await issueAPI.updatePriority(
        issueId,
        priority,
        remarks.trim() || `Priority adjusted from ${currentPriority} to ${priority}`
      );
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractApiError(err, "Failed to update priority"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Adjust Priority Level"
      subtitle={`Incident #${issueId.slice(-6).toUpperCase()}: "${issueTitle.slice(0, 50)}${issueTitle.length > 50 ? "..." : ""}"`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs text-[#FCA5A5] bg-[#EF4444]/12 border border-[#EF4444]/35 rounded-xl">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider">
              Current Priority:
            </span>
            <PriorityBadge priority={currentPriority} size="sm" />
          </div>

          <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-2">
            Select New Priority Level *
          </label>

          <div className="space-y-2">
            {priorities.map((p) => (
              <label
                key={p.value}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  priority === p.value
                    ? "border-[#6655F5] bg-[#6655F5]/15 ring-1 ring-[#6655F5]/50"
                    : "border-white/10 bg-[#0B1326] hover:border-white/20 hover:bg-[#131f3a]"
                }`}
              >
                <input
                  type="radio"
                  name="priority"
                  value={p.value}
                  checked={priority === p.value}
                  onChange={() => setPriority(p.value)}
                  className="mt-0.5 accent-[#6655F5] cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#F8FAFC]">{p.label}</span>
                    <PriorityBadge priority={p.value} size="sm" />
                  </div>
                  <p className="text-[11px] text-[#AAB5C8] mt-0.5">{p.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
            Audit Reason for Priority Adjustment *
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            required
            placeholder="Explain why this priority is being escalated or de-escalated (e.g., Heavy rain forecasted, proximity to elementary school, structural crack widening)..."
            className="w-full text-xs input-midnight rounded-xl p-3"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || priority === currentPriority}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl btn-brand cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CheckCircle size={14} />
            )}
            <span>Update Priority</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
