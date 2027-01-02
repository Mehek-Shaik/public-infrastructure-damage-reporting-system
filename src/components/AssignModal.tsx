import React, { useEffect, useState } from "react";
import { Modal } from "./Modal";
import { adminAPI } from "../api/client";
import { User } from "../types";
import { extractApiError } from "../utils/format";
import { UserCheck, AlertCircle, Loader2 } from "lucide-react";

interface AssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  issueId: string;
  issueTitle: string;
  currentAuthorityId?: string | null;
  onSuccess: () => void;
}

export const AssignModal: React.FC<AssignModalProps> = ({
  isOpen,
  onClose,
  issueId,
  issueTitle,
  currentAuthorityId,
  onSuccess,
}) => {
  const [authorities, setAuthorities] = useState<User[]>([]);
  const [selectedAuthorityId, setSelectedAuthorityId] = useState<string>("");
  const [remarks, setRemarks] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadAuthorities();
      setSelectedAuthorityId(currentAuthorityId || "");
      setRemarks("");
      setError(null);
    }
  }, [isOpen, currentAuthorityId]);

  const loadAuthorities = async () => {
    setIsLoading(true);
    try {
      const res = await adminAPI.getAuthorities();
      const activeOfficers = res.data.filter((a) => a.isActive !== false && a.enabled !== false);
      setAuthorities(activeOfficers);
      if (!currentAuthorityId && activeOfficers.length > 0) {
        setSelectedAuthorityId(activeOfficers[0].id);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load authority officers"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAuthorityId) {
      setError("Please select an authority officer");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await adminAPI.assignIssue(issueId, selectedAuthorityId, remarks);
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractApiError(err, "Failed to assign issue"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Authority Officer"
      subtitle={`Assigning: "${issueTitle.slice(0, 50)}${issueTitle.length > 50 ? "..." : ""}"`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs text-[#FCA5A5] bg-[#EF4444]/12 border border-[#EF4444]/35 rounded-lg">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
            Select Municipal Authority Officer *
          </label>
          {isLoading ? (
            <div className="py-2 text-xs text-[#AAB5C8] flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-[#8DBDFF]" /> Loading officers...
            </div>
          ) : (
            <select
              id="select-authority"
              value={selectedAuthorityId}
              onChange={(e) => setSelectedAuthorityId(e.target.value)}
              required
              className="w-full text-xs input-midnight rounded-xl px-3 py-2.5"
            >
              <option value="" disabled>
                -- Choose an assigned officer --
              </option>
              {authorities.map((auth) => (
                <option key={auth.id} value={auth.id}>
                  {auth.name}
                  {auth.department ? ` · ${auth.department}` : ""}
                  {auth.serviceArea ? ` (${auth.serviceArea})` : ` (${auth.email})`}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
            Assignment Remarks / Instructions
          </label>
          <textarea
            id="input-assign-remarks"
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Dispatched to road maintenance division for asphalt patch crew..."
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
            id="btn-confirm-assign"
            disabled={isSubmitting || isLoading}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl btn-brand cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <UserCheck size={14} />
            )}
            <span>Confirm Assignment</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
