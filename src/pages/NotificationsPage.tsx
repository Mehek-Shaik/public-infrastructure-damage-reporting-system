import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CitizenLayout } from "../layouts/CitizenLayout";
import { AuthorityLayout } from "../layouts/AuthorityLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { useAuth } from "../context/AuthContext";
import { notificationAPI } from "../services/api";
import { NotificationItem } from "../types";
import { extractApiError, formatDate } from "../utils/format";
import { Bell, CheckCheck, CheckCircle2, MessageSquare, Trash2, UserCheck, Wrench } from "lucide-react";

const typeIcon = (type: NotificationItem["type"]) => {
  switch (type) {
    case "ASSIGNMENT":
      return <UserCheck size={16} className="text-[#67E8D6]" />;
    case "RESOLUTION":
      return <CheckCircle2 size={16} className="text-[#86EFAC]" />;
    case "COMMENT":
      return <MessageSquare size={16} className="text-[#A59BFF]" />;
    case "STATUS_UPDATE":
      return <Wrench size={16} className="text-[#FDBA74]" />;
    default:
      return <Bell size={16} className="text-[#8DBDFF]" />;
  }
};

export const NotificationsPage: React.FC = () => {
  const { user, authReady } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const uid = user?.id;

  useEffect(() => {
    if (!authReady || !uid) return;
    setLoading(true);
    setError(null);
    const unsubscribe = notificationAPI.subscribeMyNotifications(
      uid,
      (list) => {
        setItems(list);
        setLoading(false);
      },
      (err) => {
        setError(extractApiError(err, "Unable to load notifications."));
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  const unreadIds = items.filter((n) => !n.isRead).map((n) => n.id);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationAPI.markAsRead(id);
    } catch (err) {
      setError(extractApiError(err, "Could not mark notification as read."));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllAsRead(unreadIds);
    } catch (err) {
      setError(extractApiError(err, "Could not mark all notifications as read."));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationAPI.deleteNotification(id);
    } catch (err) {
      setError(extractApiError(err, "Could not delete notification."));
    }
  };

  const Layout =
    user?.role === "ADMIN"
      ? AdminLayout
      : user?.role === "AUTHORITY"
      ? AuthorityLayout
      : CitizenLayout;
  const breadcrumb =
    user?.role === "ADMIN"
      ? "Admin Console / Notifications"
      : user?.role === "AUTHORITY"
      ? "Authority Portal / Notifications"
      : "Citizen Portal / Notifications";
  const emptyCtaPath =
    user?.role === "ADMIN"
      ? "/admin/issues"
      : user?.role === "AUTHORITY"
      ? "/authority/issues"
      : "/citizen/tracking";
  const emptyCtaLabel =
    user?.role === "CITIZEN" ? "Track Reports" : "Open Issue Queue";

  return (
    <Layout title="Notifications" breadcrumb={breadcrumb}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#AAB5C8]">
            Real-time alerts from Cloud Firestore for status changes, assignments, and comments.
          </p>
          {unreadIds.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/10 bg-[#101A30] hover:bg-[#162340] text-xs font-semibold text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <CheckCheck size={14} />
              <span>Mark all read ({unreadIds.length})</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-[#EF4444]/12 border border-[#EF4444]/35 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="surface-card rounded-xl p-8 text-center text-sm text-[#AAB5C8]">
            Loading notifications...
          </div>
        ) : items.length === 0 ? (
          <div className="surface-card rounded-xl p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#6655F5]/15 border border-[#6655F5]/30 text-[#A59BFF] flex items-center justify-center mx-auto">
              <Bell size={20} />
            </div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              You're all caught up
            </h2>
            <p className="text-xs text-[#AAB5C8] max-w-sm mx-auto">
              Updates will appear here automatically whenever reports change status, receive
              assignments, or get new remarks.
            </p>
            <div className="pt-2">
              <Link
                to={emptyCtaPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg btn-brand text-xs font-semibold"
              >
                {emptyCtaLabel}
              </Link>
            </div>
          </div>
        ) : (
          <div className="surface-card rounded-xl divide-y divide-white/5 overflow-hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                  item.isRead ? "bg-transparent" : "bg-[#6655F5]/10"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#0B1326] border border-white/10 flex items-center justify-center shrink-0">
                    {typeIcon(item.type)}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#F8FAFC]">{item.title}</p>
                      {!item.isRead && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8DBDFF] bg-[#579BFF]/15 border border-[#579BFF]/30 px-1.5 py-0.5 rounded">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#AAB5C8] leading-relaxed">{item.message}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-[#AAB5C8]/75">
                      <span className="font-mono">{formatDate(item.createdAt, true)}</span>
                      {item.reportId && (
                        <Link
                          to={`/issues/${item.reportId}`}
                          className="font-semibold text-[#8DBDFF] hover:text-[#67E8D6] transition-colors"
                        >
                          Open Report
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#F8FAFC] hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete notification"
                    className="p-1.5 rounded-lg text-[#AAB5C8] hover:text-[#FCA5A5] hover:bg-[#EF4444]/15 transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
