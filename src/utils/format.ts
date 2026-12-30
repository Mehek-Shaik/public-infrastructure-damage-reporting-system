import { formatFirebaseErrorMessage } from "../firebase/errors";
import { Issue } from "../types";

export const formatDate = (isoString?: string | null, withTime = false): string => {
  if (!isoString) return "—";
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    if (withTime) {
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
};

export const formatShortId = (id?: string | number | null): string => {
  if (!id) return "—";
  const str = String(id);
  return str.length > 8 ? `#${str.slice(-6).toUpperCase()}` : `#${str}`;
};

export const formatCoord = (value?: number | null): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return value.toFixed(5);
};

export const getCategoryLabel = (issue: Pick<Issue, "category"> | null | undefined): string => {
  if (!issue) return "General";
  if (typeof issue.category === "string") return issue.category || "General";
  return (issue.category as unknown as { name?: string })?.name || "General";
};

export const extractApiError = (
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string => {
  return formatFirebaseErrorMessage(err, fallback);
};
