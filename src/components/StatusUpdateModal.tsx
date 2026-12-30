import React, { useState, useEffect, useRef } from "react";
import { Modal } from "./Modal";
import { issueAPI, uploadAPI } from "../api/client";
import { IssueStatus } from "../types";
import { StatusBadge } from "./StatusBadge";
import { useAuth } from "../context/AuthContext";
import { ALLOWED_TRANSITIONS } from "../utils/constants";
import { extractApiError } from "../utils/format";
import { CheckCircle, AlertCircle, Loader2, Image, Calendar, CheckSquare, XCircle, Upload, Info } from "lucide-react";

interface StatusUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  issueId: string;
  currentStatus: IssueStatus;
  issueTitle: string;
  onSuccess: () => void;
  initialStatus?: IssueStatus;
}

export const StatusUpdateModal: React.FC<StatusUpdateModalProps> = ({
  isOpen,
  onClose,
  issueId,
  currentStatus,
  issueTitle,
  onSuccess,
  initialStatus,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const allowedNext = isAdmin
    ? (["UNDER_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "REJECTED"] as IssueStatus[]).filter(
        (s) => s !== currentStatus
      )
    : ALLOWED_TRANSITIONS[currentStatus] || [];

  const [newStatus, setNewStatus] = useState<IssueStatus>(
    initialStatus && allowedNext.includes(initialStatus)
      ? initialStatus
      : allowedNext[0] || currentStatus
  );
  const [remarks, setRemarks] = useState("");
  const [resolutionRemarks, setResolutionRemarks] = useState("");
  const [resolutionImageUrl, setResolutionImageUrl] = useState("");
  const [resolutionDate, setResolutionDate] = useState(new Date().toISOString().slice(0, 16));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const nextDefault =
        initialStatus && allowedNext.includes(initialStatus)
          ? initialStatus
          : allowedNext[0] || currentStatus;
      setNewStatus(nextDefault);
      setRemarks("");
      setResolutionRemarks("");
      setResolutionImageUrl("");
      setResolutionDate(new Date().toISOString().slice(0, 16));
      setError(null);
    }
  }, [isOpen, currentStatus, initialStatus]);

  const allStatuses: { value: IssueStatus; label: string; desc: string }[] = [
    { value: "UNDER_REVIEW", label: "Under Review", desc: "Report inspected by department officials" },
    { value: "ASSIGNED", label: "Assigned", desc: "Assigned to a specific field officer or repair contractor" },
    { value: "IN_PROGRESS", label: "In Progress", desc: "Work crew or maintenance vehicles active on site" },
    { value: "RESOLVED", label: "Resolved", desc: "Physical repair completed and site verified safe" },
    { value: "REJECTED", label: "Rejected", desc: "Report duplicate, invalid, or outside municipal jurisdiction" },
  ];

  const selectableStatuses = allStatuses.filter((st) => allowedNext.includes(st.value));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStatus === currentStatus || !allowedNext.includes(newStatus)) {
      setError("Please select a valid next workflow status");
      return;
    }

    if (newStatus === "REJECTED" && !remarks.trim()) {
      setError("A rejection reason is strictly required when rejecting a report");
      return;
    }

    if (newStatus === "RESOLVED" && !resolutionRemarks.trim() && !remarks.trim()) {
      setError("Resolution outcome notes or remarks are required");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await issueAPI.updateStatus(issueId, {
        status: newStatus,
        remarks: remarks.trim() || resolutionRemarks.trim() || `Status updated to ${newStatus}`,
        resolutionRemarks: newStatus === "RESOLVED" ? (resolutionRemarks.trim() || remarks.trim()) : undefined,
        resolutionImageUrl: newStatus === "RESOLVED" ? resolutionImageUrl.trim() || undefined : undefined,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(extractApiError(err, "Failed to update status"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Report Status & Progress"
      subtitle={`Incident #${issueId.slice(-6).toUpperCase()}: "${issueTitle.slice(0, 50)}${issueTitle.length > 50 ? "..." : ""}"`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Current Status:
            </span>
            <StatusBadge status={currentStatus} size="sm" />
          </div>

          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Select Next Workflow Status *
          </label>

          {selectableStatuses.length === 0 ? (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
              <Info size={16} className="text-slate-400 shrink-0 mt-0.5" />
              <span>
                This report is already in a terminal status ({currentStatus.replace(/_/g, " ")}). No further workflow transitions are permitted for your role.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {selectableStatuses.map((st) => (
                <label
                  key={st.value}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                    newStatus === st.value
                      ? "border-blue-500 bg-blue-50/60 shadow-xs"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="status"
                    value={st.value}
                    checked={newStatus === st.value}
                    onChange={() => setNewStatus(st.value)}
                    className="mt-0.5 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900">{st.label}</span>
                      <StatusBadge status={st.value} size="sm" />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{st.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {!isAdmin && selectableStatuses.length > 0 && (
            <p className="mt-2 text-[11px] text-slate-500">
              Workflow: SUBMITTED → UNDER REVIEW → ASSIGNED → IN PROGRESS → RESOLVED (or REJECTED during review/assignment).
            </p>
          )}
        </div>

        {/* Rejection Reason notice if REJECTED is selected */}
        {newStatus === "REJECTED" && (
          <div className="p-3 bg-red-50/80 border border-red-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-red-800">
              <XCircle size={14} className="text-red-600" />
              <span>Rejection Reason Required</span>
            </div>
            <p className="text-[11px] text-red-600">
              Please state clearly in the remarks below why this damage report is rejected (e.g. out of jurisdiction, private property, duplicate submission, or unverified location).
            </p>
          </div>
        )}

        {/* Resolution Proof Section when RESOLVED is selected */}
        {newStatus === "RESOLVED" && (
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3.5 animate-in fade-in duration-150">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <CheckSquare size={16} className="text-emerald-600" />
              <span>Resolution Proof & Completion Verification</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Resolution Remarks & Outcome *
                </label>
                <textarea
                  id="input-resolution-remarks"
                  rows={2}
                  value={resolutionRemarks}
                  onChange={(e) => setResolutionRemarks(e.target.value)}
                  placeholder="Describe repair actions performed (e.g., Cold-mix asphalt applied, roller compacted, tested for level surface; barrier removed)..."
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Image size={13} className="text-slate-500" />
                    <span>Resolution Proof Photo (Optional)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <Upload size={12} />
                    <span>{isUploadingPhoto ? "Uploading..." : "Upload from Device"}</span>
                  </button>
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setIsUploadingPhoto(true);
                    try {
                      const url = await uploadAPI.uploadImage(file, "resolution", issueId);
                      setResolutionImageUrl(url);
                    } catch (err) {
                      setError(extractApiError(err, "Failed to upload repair photo"));
                    } finally {
                      setIsUploadingPhoto(false);
                    }
                  }}
                />

                <div className="flex gap-2">
                  <input
                    type="url"
                    id="input-resolution-photo"
                    value={resolutionImageUrl}
                    onChange={(e) => setResolutionImageUrl(e.target.value)}
                    placeholder="https://... or upload photo from device"
                    className="flex-1 text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingPhoto ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                    <span>File</span>
                  </button>
                </div>

                {resolutionImageUrl && (
                  <div className="mt-2 flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-emerald-200">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolutionImageUrl}
                        alt="Resolution Preview"
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="text-[11px] text-slate-600 min-w-0">
                        <p className="font-semibold text-emerald-800">Resolution Photo Attached</p>
                        <p className="text-[10px] text-slate-400 truncate max-w-xs">{resolutionImageUrl}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResolutionImageUrl("")}
                      className="text-xs text-rose-600 hover:text-rose-800 font-semibold px-2 py-1 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Calendar size={13} className="text-slate-500" />
                  <span>Completion Date & Time</span>
                </label>
                <input
                  type="datetime-local"
                  id="input-resolution-date"
                  value={resolutionDate}
                  onChange={(e) => setResolutionDate(e.target.value)}
                  className="w-full sm:w-64 text-xs bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* General Audit Remarks */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            {newStatus === "REJECTED"
              ? "Rejection Reason (Strictly Required) *"
              : newStatus === "RESOLVED"
              ? "Additional Administrative / Log Remarks (Optional)"
              : "Audit Remarks / Work Notes *"}
          </label>
          <textarea
            id="input-status-remarks"
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            required={newStatus === "REJECTED" || (newStatus !== "RESOLVED" && newStatus !== currentStatus)}
            placeholder={
              newStatus === "REJECTED"
                ? "State detailed rejection reason..."
                : "Explain progress or reason for transitioning this status..."
            }
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            id="btn-confirm-status"
            disabled={isSubmitting || newStatus === currentStatus}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
              newStatus === "RESOLVED"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : newStatus === "REJECTED"
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isSubmitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CheckCircle size={14} />
            )}
            <span>
              {newStatus === "RESOLVED"
                ? "Confirm Resolution & Save Proof"
                : newStatus === "REJECTED"
                ? "Reject Incident Report"
                : "Apply Status Change"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
