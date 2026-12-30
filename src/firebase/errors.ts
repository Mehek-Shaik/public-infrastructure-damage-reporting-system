import { auth } from "./config";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirebaseErrorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (!err) return fallback;
  const raw = err instanceof Error ? err.message : String(err);

  // Unwrap structured FirestoreErrorInfo JSON if thrown by handleFirestoreError
  if (raw.startsWith("{") && raw.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(raw) as FirestoreErrorInfo;
      const inner = parsed.error || "";
      if (inner.includes("Quota exceeded")) {
        return "Daily Firestore quota exceeded. Quota resets at midnight Pacific Time.";
      }
      if (inner.includes("Missing or insufficient permissions") || inner.includes("permission-denied")) {
        if (auth.currentUser && !auth.currentUser.emailVerified) {
          return "Please verify your email address before performing this action (or sign in with Google).";
        }
        return "You do not have permission to perform this action.";
      }
      return inner || fallback;
    } catch {
      // fall through
    }
  }

  const code = (err as { code?: string })?.code || "";
  switch (code) {
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not yet enabled in Firebase Console. Use Sign in with Google, or enable Email/Password under Authentication → Sign-in method.";
    case "auth/popup-closed-by-user":
      return "Sign-in window was closed before finishing.";
    case "auth/popup-blocked":
      return "Browser blocked the sign-in popup. Please allow popups for this site and try again.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password should be at least 8 characters long.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "storage/unauthorized":
    case "storage/bucket-not-found":
    case "storage/unknown":
      return "Firebase Storage is not enabled or rules are not deployed yet. Enable Storage in the Firebase Console, or submit the report with an optional HTTPS image URL.";
    default:
      if (raw.includes("Quota exceeded")) {
        return "Daily Firestore quota exceeded. Quota resets at midnight Pacific Time.";
      }
      return raw || fallback;
  }
}
