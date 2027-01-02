import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { CitizenLayout } from "../layouts/CitizenLayout";
import { AuthorityLayout } from "../layouts/AuthorityLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { feedbackAPI, issueAPI } from "../services/api";
import { FeedbackItem, Issue, IssueStatus } from "../types";
import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/StatusBadge";
import { PriorityBadge } from "../components/PriorityBadge";
import { LeafletMap } from "../components/LeafletMap";
import { StatusTimeline } from "../components/StatusTimeline";
import { StatusUpdateModal } from "../components/StatusUpdateModal";
import { PriorityModal } from "../components/PriorityModal";
import { AssignModal } from "../components/AssignModal";
import { SafeImage } from "../components/SafeImage";
import { ErrorBanner } from "../components/ErrorBanner";
import {
  extractApiError,
  formatCoord,
  formatDate,
  formatShortId,
  getCategoryLabel,
} from "../utils/format";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  HardHat,
  Loader2,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
  XCircle,
  AlertTriangle,
} from "lucide-react";

export const IssueDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusModalInitial, setStatusModalInitial] = useState<IssueStatus | undefined>(undefined);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);

  const loadIssue = async (issueId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await issueAPI.getById(issueId);
      setIssue(res.data);
      if (res.data.status === "RESOLVED" && user?.role === "CITIZEN") {
        const fb = await feedbackAPI.getForReport(issueId);
        setFeedbackList(fb);
      }
    } catch (err) {
      setError(extractApiError(err, "Unable to load this report."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue) return;
    setActionError(null);
    setFbSubmitting(true);
    try {
      const created = await feedbackAPI.submitFeedback({
        reportId: issue.id,
        rating: fbRating,
        comment: fbComment.trim(),
      });
      setFeedbackList((prev) => [created, ...prev]);
      setFbComment("");
    } catch (err) {
      setActionError(extractApiError(err, "Failed to submit feedback."));
    } finally {
      setFbSubmitting(false);
    }
  };

  useEffect(() => {
    if (id) loadIssue(id);
  }, [id]);

  const handleClaim = async () => {
    if (!issue) return;
    setActionError(null);
    setIsClaiming(true);
    try {
      await issueAPI.claim(issue.id);
      loadIssue(issue.id);
    } catch (err) {
      setActionError(extractApiError(err, "Failed to claim report."));
    } finally {
      setIsClaiming(false);
    }
  };

  const handleQuickStatus = async (status: IssueStatus, note: string) => {
    if (!issue) return;
    setActionError(null);
    try {
      await issueAPI.updateStatus(issue.id, { status, note });
      loadIssue(issue.id);
    } catch (err) {
      setActionError(extractApiError(err, "Failed to update status."));
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !issue) return;
    setActionError(null);
    setIsSubmittingComment(true);
    try {
      await issueAPI.addComment(issue.id, commentText.trim());
      setCommentText("");
      loadIssue(issue.id);
    } catch (err) {
      setActionError(extractApiError(err, "Failed to post remark."));
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const isAdmin = user?.role === "ADMIN";
  const isAuthority = user?.role === "AUTHORITY";
  const isAssignedAuthority = Boolean(isAuthority && issue && issue.assignedAuthorityId === user?.id);
  const canUpdateStatus = Boolean(isAdmin || isAssignedAuthority);
  const canClaim = Boolean(isAuthority && issue && issue.assignedAuthorityId !== user?.id);

  const innerContent = isLoading ? (
    <div className="py-20 flex items-center justify-center gap-2 text-sm text-[#AAB5C8]">
      <Loader2 size={18} className="animate-spin text-[#67E8D6]" />
      <span>Loading report details...</span>
    </div>
  ) : error || !issue ? (
    <div className="max-w-lg mx-auto py-12 space-y-4">
      <ErrorBanner
        title="Report unavailable"
        message={error || "The requested report could not be found."}
        onRetry={id ? () => loadIssue(id) : undefined}
      />
      <Link
        to={user?.role === "CITIZEN" ? "/citizen/my-reports" : "/"}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors"
      >
        <ArrowLeft size={15} />
        <span>Return to reports</span>
      </Link>
    </div>
  ) : (
    <div className="space-y-6">
      {actionError && <ErrorBanner message={actionError} />}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] transition-colors cursor-pointer self-start"
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>

        {(isAdmin || isAuthority) && (
          <div className="flex flex-wrap items-center gap-2">
            {canClaim && (
              <button
                type="button"
                onClick={handleClaim}
                disabled={isClaiming}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg btn-brand text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <UserCheck size={14} />
                <span>Claim Report</span>
              </button>
            )}
            {canUpdateStatus && issue.status === "SUBMITTED" && (
              <button
                type="button"
                onClick={() => handleQuickStatus("UNDER_REVIEW", "Initial review started.")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#6655F5]/40 bg-[#6655F5]/15 hover:bg-[#6655F5]/25 text-[#B8B0FF] text-xs font-semibold cursor-pointer transition-colors"
              >
                <Clock size={14} />
                <span>Start Review</span>
              </button>
            )}
            {canUpdateStatus &&
              issue.status !== "IN_PROGRESS" &&
              issue.status !== "RESOLVED" &&
              issue.status !== "REJECTED" && (
                <button
                  type="button"
                  onClick={() => handleQuickStatus("IN_PROGRESS", "Field repair work started.")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#F97316]/40 bg-[#F97316]/15 hover:bg-[#F97316]/25 text-[#FDBA74] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Wrench size={14} />
                  <span>Mark In Progress</span>
                </button>
              )}
            {canUpdateStatus && issue.status !== "RESOLVED" && (
              <button
                type="button"
                onClick={() => {
                  setStatusModalInitial("RESOLVED");
                  setStatusModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16A34A] hover:bg-[#22C55E] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <CheckCircle2 size={14} />
                <span>Resolve</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAssignModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg btn-brand text-xs font-semibold cursor-pointer"
              >
                <UserCheck size={14} />
                <span>Assign</span>
              </button>
            )}
            {canUpdateStatus && (
              <button
                type="button"
                onClick={() => setPriorityModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-[#101A30] hover:bg-[#162340] text-[#F8FAFC] text-xs font-semibold cursor-pointer transition-colors"
              >
                <AlertTriangle size={14} className="text-[#FDBA74]" />
                <span>Priority</span>
              </button>
            )}
            {canUpdateStatus && issue.status !== "REJECTED" && issue.status !== "RESOLVED" && (
              <button
                type="button"
                onClick={() => {
                  setStatusModalInitial("REJECTED");
                  setStatusModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 text-[#FCA5A5] hover:bg-[#EF4444]/20 text-xs font-semibold cursor-pointer transition-colors"
              >
                <XCircle size={14} />
                <span>Reject</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="surface-card rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="text-xs text-[#AAB5C8] flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#F8FAFC]">{getCategoryLabel(issue)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatShortId(issue.id)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDate(issue.createdAt, true)}</span>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={issue.priority} size="sm" />
                <StatusBadge status={issue.status} size="sm" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                {issue.title || getCategoryLabel(issue)}
              </h2>
              <p className="text-sm text-[#AAB5C8] leading-relaxed whitespace-pre-line">
                {issue.description}
              </p>
            </div>

            {issue.imageUrl && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#AAB5C8]">Submitted Photo</p>
                <div className="rounded-lg overflow-hidden border border-white/10 bg-[#0B1326]">
                  <SafeImage
                    src={issue.imageUrl}
                    alt={`${getCategoryLabel(issue)} evidence`}
                    className="w-full max-h-96 object-cover"
                    fallbackClassName="w-full h-48"
                    fallbackLabel="Report photo could not be loaded"
                  />
                </div>
              </div>
            )}

            {issue.status === "RESOLVED" && (
              <div className="rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#86EFAC] font-semibold text-sm">
                    <ShieldCheck size={17} />
                    <span>Resolution Details</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#86EFAC]/90">
                    {formatDate(issue.resolvedAt || issue.resolutionDate, true)}
                  </span>
                </div>
                {(issue.resolutionDescription || issue.resolutionRemarks) && (
                  <p className="text-sm text-[#F8FAFC] leading-relaxed">
                    {issue.resolutionDescription || issue.resolutionRemarks}
                  </p>
                )}
                {issue.resolutionImageUrl && (
                  <div className="rounded-lg overflow-hidden border border-[#22C55E]/30 bg-[#0B1326]">
                    <SafeImage
                      src={issue.resolutionImageUrl}
                      alt="Resolution proof"
                      className="w-full max-h-72 object-cover"
                      fallbackClassName="w-full h-40"
                      fallbackLabel="Resolution photo could not be loaded"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-2.5 text-xs text-[#AAB5C8]">
                <MapPin size={16} className="text-[#67E8D6] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#F8FAFC]">{issue.address}</p>
                  <p className="font-mono tabular-nums text-[#AAB5C8] mt-0.5">
                    {formatCoord(issue.latitude)}, {formatCoord(issue.longitude)}
                  </p>
                </div>
              </div>
              <LeafletMap
                mode="viewer"
                height="260px"
                initialLat={issue.latitude}
                initialLng={issue.longitude}
                zoom={15}
                issues={[issue]}
              />
            </div>
          </section>

          {/* Comments */}
          <section className="surface-card rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare size={16} className="text-[#8DBDFF]" />
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Remarks ({issue.comments?.length || 0})
              </h3>
            </div>

            {issue.comments && issue.comments.length > 0 ? (
              <div className="divide-y divide-white/5">
                {issue.comments.map((c) => (
                  <div key={c.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F8FAFC]">
                        {c.user.name} <span className="font-normal text-[#AAB5C8]">· {c.user.role}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#AAB5C8]/75">
                        {formatDate(c.createdAt, true)}
                      </span>
                    </div>
                    <p className="text-sm text-[#AAB5C8] whitespace-pre-line">{c.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#AAB5C8]">No remarks added yet.</p>
            )}

            <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a note or question..."
                className="flex-1 px-3.5 py-2 text-sm input-midnight rounded-lg"
              />
              <button
                type="submit"
                disabled={isSubmittingComment || !commentText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-brand text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                <Send size={13} />
                <span>Post</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right Sidebar: Status History & Assignment */}
        <div className="space-y-6">
          <section className="surface-card rounded-xl p-6 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] border-b border-white/10 pb-3">
              Status History
            </h3>
            <StatusTimeline history={issue.statusHistory || []} />
          </section>

          <section className="surface-card rounded-xl p-6 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
              Assigned Department
            </h3>
            {issue.assignedAuthority ? (
              <div className="space-y-1 text-[#AAB5C8]">
                <p className="font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <HardHat size={14} className="text-[#67E8D6]" />
                  <span>{issue.assignedAuthority.name}</span>
                </p>
                {issue.assignedAuthority.department && (
                  <p>{issue.assignedAuthority.department}</p>
                )}
                {issue.assignedAuthority.email && <p>{issue.assignedAuthority.email}</p>}
              </div>
            ) : (
              <p className="text-[#AAB5C8]">Pending municipal triage and assignment.</p>
            )}
          </section>

          {issue.status === "RESOLVED" && user?.role === "CITIZEN" && (
            <section className="surface-card rounded-xl p-6 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Resolution Feedback
              </h3>
              {feedbackList.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {feedbackList.map((fb) => (
                    <div key={fb.id} className="p-3 rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 space-y-1">
                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: fb.rating }).map((_, idx) => (
                          <Star key={idx} size={13} fill="currentColor" />
                        ))}
                        <span className="ml-1 font-semibold text-[#86EFAC]">{fb.rating}/5</span>
                      </div>
                      {fb.comment && <p className="text-[#F8FAFC]">{fb.comment}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSubmitFeedback} className="space-y-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFbRating(star)}
                        className="p-1 text-amber-400 cursor-pointer"
                        aria-label={`Rate ${star} out of 5`}
                      >
                        <Star size={18} fill={star <= fbRating ? "currentColor" : "none"} />
                      </button>
                    ))}
                    <span className="ml-1.5 text-xs font-semibold text-[#AAB5C8]">
                      {fbRating}/5
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                    placeholder="Share how satisfied you are with the repair..."
                    className="w-full px-3 py-2 text-xs input-midnight rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={fbSubmitting}
                    className="w-full py-2 rounded-lg bg-[#16A34A] hover:bg-[#22C55E] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {fbSubmitting ? "Submitting..." : "Submit Feedback"}
                  </button>
                </form>
              )}
            </section>
          )}
        </div>
      </div>

      {statusModalOpen && (
        <StatusUpdateModal
          isOpen={statusModalOpen}
          onClose={() => {
            setStatusModalOpen(false);
            setStatusModalInitial(undefined);
          }}
          issueId={issue.id}
          currentStatus={issue.status}
          initialStatus={statusModalInitial}
          issueTitle={issue.title || getCategoryLabel(issue)}
          onSuccess={() => loadIssue(issue.id)}
        />
      )}
      {priorityModalOpen && (
        <PriorityModal
          isOpen={priorityModalOpen}
          onClose={() => setPriorityModalOpen(false)}
          issueId={issue.id}
          currentPriority={issue.priority}
          issueTitle={issue.title || getCategoryLabel(issue)}
          onSuccess={() => loadIssue(issue.id)}
        />
      )}
      {assignModalOpen && (
        <AssignModal
          isOpen={assignModalOpen}
          onClose={() => setAssignModalOpen(false)}
          issueId={issue.id}
          issueTitle={issue.title || getCategoryLabel(issue)}
          currentAuthorityId={issue.assignedAuthorityId}
          onSuccess={() => loadIssue(issue.id)}
        />
      )}
    </div>
  );

  const title = issue ? getCategoryLabel(issue) : "Report Details";
  if (user?.role === "ADMIN") {
    return (
      <AdminLayout title={title} breadcrumb={`Admin Console / All Issues / ${formatShortId(id)}`}>
        {innerContent}
      </AdminLayout>
    );
  }
  if (user?.role === "AUTHORITY") {
    return (
      <AuthorityLayout title={title} breadcrumb={`Authority Portal / Issue Queue / ${formatShortId(id)}`}>
        {innerContent}
      </AuthorityLayout>
    );
  }
  return (
    <CitizenLayout title={title} breadcrumb={`Citizen Portal / My Reports / ${formatShortId(id)}`}>
      {innerContent}
    </CitizenLayout>
  );
};
