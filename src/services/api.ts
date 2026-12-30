import { initializeApp, deleteApp } from "firebase/app";
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  reauthenticateWithCredential,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile as updateAuthProfile,
} from "firebase/auth";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import firebaseConfig from "../../firebase-applet-config.json";
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  storage,
} from "../firebase/config";
import {
  OperationType,
  formatFirebaseErrorMessage,
  handleFirestoreError,
} from "../firebase/errors";
import {
  AdminAnalytics,
  ApiResponse,
  AuditLog,
  AuthResponse,
  AuthorityStats,
  Category,
  CitizenDashboardSummary,
  Comment,
  DashboardStats,
  FeedbackItem,
  Issue,
  IssueStatus,
  NotificationItem,
  PaginationMeta,
  Priority,
  Role,
  StatusHistory,
  User,
} from "../types";
import {
  ALLOWED_IMAGE_TYPES,
  ALLOWED_TRANSITIONS,
  ISSUE_CATEGORIES,
  MAX_IMAGE_SIZE_BYTES,
} from "../utils/constants";

// Compatibility no-ops (Firebase Auth manages tokens natively)
export const setAuthToken = (_token: string | null) => {};
export const getAuthToken = (): string | null => null;

const clip = (val: string | undefined | null, maxLen: number): string =>
  (val || "").trim().slice(0, maxLen);

const assertHttpsUrl = (url: string, label = "Image URL"): string => {
  const cleaned = clip(url, 1000);
  if (!cleaned) return "";
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:") {
      throw new Error(`${label} must use HTTPS.`);
    }
    return cleaned;
  } catch {
    throw new Error(`${label} must be a valid HTTPS URL.`);
  }
};

const assertValidCoords = (lat: number, lng: number): { latitude: number; longitude: number } => {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Coordinates must be valid finite numbers within latitude [-90, 90] and longitude [-180, 180].");
  }
  return { latitude, longitude };
};

const toIso = (value: unknown): string => {
  if (!value) return new Date().toISOString();
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "object" && value !== null && "toDate" in value) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof value === "string") return value;
  return new Date().toISOString();
};

const genId = (prefix = ""): string => {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
};

const mapUserDoc = (id: string, data: Record<string, any>): User => {
  const isActive = data.isActive !== false;
  return {
    id,
    name: data.name || "Citizen",
    email: data.email || "",
    phone: data.phone || "",
    department: data.department || "",
    serviceArea: data.serviceArea || "",
    role: (data.role as Role) || "CITIZEN",
    isActive,
    enabled: isActive,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
};

const mapReportDoc = (
  id: string,
  data: Record<string, any>,
  extras?: { statusHistory?: StatusHistory[]; comments?: Comment[] }
): Issue => ({
  id,
  title: data.title || "",
  description: data.description || "",
  category: data.category || "Other",
  categoryId: data.categoryId || undefined,
  latitude: Number(data.latitude ?? 0),
  longitude: Number(data.longitude ?? 0),
  address: data.address || "",
  imageUrl: data.imageUrl || null,
  status: (data.status as IssueStatus) || "SUBMITTED",
  priority: (data.priority as Priority) || "MEDIUM",
  citizenId: data.citizenId,
  citizen: data.citizenId
    ? {
        id: data.citizenId,
        name: data.citizenName || "Citizen",
        email: "",
        role: "CITIZEN",
      }
    : undefined,
  assignedAuthorityId: data.assignedAuthorityId || null,
  assignedAuthority: data.assignedAuthorityId
    ? {
        id: data.assignedAuthorityId,
        name: data.assignedAuthorityName || "Authority Officer",
        department: data.assignedAuthorityDepartment || undefined,
        role: "AUTHORITY",
      }
    : null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
  resolvedAt: data.resolvedAt ? toIso(data.resolvedAt) : null,
  resolutionDescription: data.resolutionDescription || null,
  resolutionRemarks: data.resolutionDescription || null,
  resolutionImageUrl: data.resolutionImageUrl || null,
  resolutionDate: data.resolvedAt ? toIso(data.resolvedAt) : null,
  statusHistory: extras?.statusHistory,
  comments: extras?.comments,
});

const mapCategoryDoc = (id: string, data: Record<string, any>): Category => {
  const isActive = data.isActive !== false;
  return {
    id,
    name: data.name || "",
    description: data.description || "",
    isActive,
    active: isActive,
    createdAt: toIso(data.createdAt),
  };
};

const requireSignedIn = () => {
  const u = auth.currentUser;
  if (!u) {
    throw new Error("Please sign in to continue.");
  }
  return u;
};

const ensureVerifiedForWrite = () => {
  const u = requireSignedIn();
  if (!u.emailVerified) {
    throw new Error(
      "Please verify your email address before submitting changes, or sign in with Google."
    );
  }
  return u;
};

async function fetchUserProfileDoc(uid: string, fromServer = false): Promise<User | null> {
  const path = `users/${uid}`;
  try {
    const refDoc = doc(db, "users", uid);
    const snap = fromServer ? await getDocFromServer(refDoc) : await getDoc(refDoc);
    if (!snap.exists()) return null;
    return mapUserDoc(snap.id, snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

const inFlightProfileLoads = new Map<string, Promise<User>>();

export async function ensureCurrentUserProfile(defaults?: {
  name?: string;
  phone?: string;
}): Promise<User> {
  const fbUser = requireSignedIn();
  const uid = fbUser.uid;

  const activePromise = inFlightProfileLoads.get(uid);
  if (activePromise) {
    return activePromise;
  }

  const promise = (async (): Promise<User> => {
    const existing = await fetchUserProfileDoc(uid);
    if (existing) {
      if (!existing.isActive) {
        await signOut(auth);
        throw new Error("Your account has been deactivated. Please contact an administrator.");
      }
      return existing;
    }

    // Align client role/email payload directly with the JWT claims evaluated by Firestore Rules
    let tokenResult = await fbUser.getIdTokenResult();
    if (fbUser.emailVerified && tokenResult.claims.email_verified !== true) {
      tokenResult = await fbUser.getIdTokenResult(true);
    }

    const tokenEmail =
      typeof tokenResult.claims.email === "string" && tokenResult.claims.email.trim()
        ? tokenResult.claims.email.trim()
        : (fbUser.email || "").trim();
    const tokenEmailVerified = tokenResult.claims.email_verified === true;

    const isBootAdmin =
      tokenEmailVerified &&
      tokenEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    const role: Role = isBootAdmin ? "ADMIN" : "CITIZEN";
    const displayName = clip(
      defaults?.name ||
        fbUser.displayName ||
        (tokenEmail ? tokenEmail.split("@")[0] : "Citizen"),
      100
    );
    const safeName = displayName.length >= 2 ? displayName : "Citizen";
    const safeEmail = clip(tokenEmail, 180);
    const safePhone = clip(defaults?.phone || fbUser.phoneNumber, 30);

    const payload: Record<string, any> = {
      id: uid,
      name: safeName,
      email: safeEmail,
      phone: safePhone,
      role,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, "users", uid), payload);
    } catch (err) {
      // If another tab or auth listener created the profile concurrently, fetch it instead of failing
      let afterRace: User | null = null;
      try {
        afterRace = await fetchUserProfileDoc(uid, true);
      } catch {
        // Ignore follow-up read failure and surface the original create error below
      }
      if (afterRace) {
        if (!afterRace.isActive) {
          await signOut(auth);
          throw new Error("Your account has been deactivated. Please contact an administrator.");
        }
        return afterRace;
      }
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
    }

    return (
      (await fetchUserProfileDoc(uid)) || {
        id: uid,
        name: safeName,
        email: safeEmail,
        phone: safePhone,
        role,
        isActive: true,
        enabled: true,
        createdAt: new Date().toISOString(),
      }
    );
  })();

  inFlightProfileLoads.set(uid, promise);
  try {
    return await promise;
  } finally {
    inFlightProfileLoads.delete(uid);
  }
}

async function writeAuditLogEntry(
  actor: User,
  action: string,
  details: string,
  report?: { id?: string; title?: string }
) {
  if (actor.role !== "ADMIN" && actor.role !== "AUTHORITY") return;
  const id = genId("log_");
  try {
    const data: Record<string, any> = {
      userId: actor.id,
      userName: clip(actor.name, 100) || "Staff",
      userRole: actor.role,
      action: clip(action, 80),
      details: clip(details, 500),
      createdAt: serverTimestamp(),
    };
    if (report?.id) data.reportId = clip(report.id, 128);
    if (report?.title) data.reportTitle = clip(report.title, 140);
    await setDoc(doc(db, "auditLogs", id), data);
  } catch {
    // Non-blocking audit logging; primary workflow already succeeded
  }
}

async function createNotificationEntry(params: {
  userId: string;
  reportId?: string;
  title: string;
  message: string;
  type: NotificationItem["type"];
}) {
  const id = genId("ntf_");
  try {
    const data: Record<string, any> = {
      userId: params.userId,
      title: clip(params.title, 140),
      message: clip(params.message, 500),
      type: params.type,
      isRead: false,
      createdAt: serverTimestamp(),
    };
    if (params.reportId) data.reportId = clip(params.reportId, 128);
    await setDoc(doc(db, "notifications", id), data);
  } catch {
    // Non-blocking notification write
  }
}

function applyFilterSortPaginate(
  items: Issue[],
  params?: {
    search?: string;
    category?: string;
    status?: string;
    priority?: string;
    dateFrom?: string;
    dateTo?: string;
    sort?: string;
    order?: "asc" | "desc";
    page?: number;
    limit?: number;
  }
): { data: Issue[]; meta: PaginationMeta } {
  let list = [...items];

  if (params?.status && params.status !== "ALL") {
    list = list.filter((i) => i.status === params.status);
  }
  if (params?.priority && params.priority !== "ALL") {
    list = list.filter((i) => i.priority === params.priority);
  }
  if (params?.category && params.category !== "ALL") {
    const target = params.category.toLowerCase();
    list = list.filter((i) => (i.category || "").toLowerCase() === target);
  }
  if (params?.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    list = list.filter(
      (i) =>
        (i.id || "").toLowerCase().includes(q) ||
        (i.title || "").toLowerCase().includes(q) ||
        (i.description || "").toLowerCase().includes(q) ||
        (i.address || "").toLowerCase().includes(q) ||
        (i.category || "").toLowerCase().includes(q) ||
        (i.citizen?.name || "").toLowerCase().includes(q) ||
        (i.assignedAuthority?.name || "").toLowerCase().includes(q)
    );
  }
  if (params?.dateFrom) {
    const fromMs = new Date(params.dateFrom).getTime();
    if (!Number.isNaN(fromMs)) {
      list = list.filter((i) => new Date(i.createdAt).getTime() >= fromMs);
    }
  }
  if (params?.dateTo) {
    const toMs = new Date(params.dateTo).getTime() + 24 * 60 * 60 * 1000 - 1;
    if (!Number.isNaN(toMs)) {
      list = list.filter((i) => new Date(i.createdAt).getTime() <= toMs);
    }
  }

  const sortField = params?.sort || "createdAt";
  const dir = params?.order === "asc" ? 1 : -1;
  list.sort((a, b) => {
    if (sortField === "priority") {
      const rank: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
      return ((rank[a.priority] || 0) - (rank[b.priority] || 0)) * dir;
    }
    if (sortField === "updatedAt") {
      return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * dir;
    }
    return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
  });

  const page = Math.max(1, params?.page || 1);
  const pageSize = Math.min(100, Math.max(1, params?.limit || 10));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;

  return {
    data: list.slice(start, start + pageSize),
    meta: { total, page, limit: pageSize, totalPages },
  };
}

// ------------------------------------------------------------------
// Health Check
// ------------------------------------------------------------------
export const healthAPI = {
  check: async (): Promise<
    ApiResponse<{
      status: string;
      database: "connected" | "connecting" | "disconnected" | "not_configured";
      cloudinary: "configured" | "not_configured";
      timestamp: string;
    }>
  > => ({
    success: true,
    data: {
      status: "ok",
      database: "connected",
      cloudinary: "not_configured",
      timestamp: new Date().toISOString(),
    },
  }),
};

// ------------------------------------------------------------------
// Authentication (Firebase Auth)
// ------------------------------------------------------------------
export const authAPI = {
  loginWithGoogle: async (): Promise<ApiResponse<AuthResponse>> => {
    const cred = await signInWithPopup(auth, googleProvider);
    const user = await ensureCurrentUserProfile();
    const token = await cred.user.getIdToken();
    return { success: true, message: "Signed in with Google.", data: { token, tokenType: "Bearer", user } };
  },
  login: async (email: string, password: string): Promise<ApiResponse<AuthResponse>> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const user = await ensureCurrentUserProfile();
    const token = await cred.user.getIdToken();
    return { success: true, message: "Signed in successfully.", data: { token, tokenType: "Bearer", user } };
  },
  register: async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword?: string;
  }): Promise<ApiResponse<AuthResponse>> => {
    if (payload.confirmPassword !== undefined && payload.password !== payload.confirmPassword) {
      throw new Error("Passwords do not match.");
    }
    const cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
    await updateAuthProfile(cred.user, { displayName: payload.name.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // ignore if verification email throttled
    }

    const user = await ensureCurrentUserProfile({
      name: payload.name,
      phone: payload.phone,
    });
    const token = await cred.user.getIdToken();
    return {
      success: true,
      message: "Account created. Please check your inbox to verify your email.",
      data: { token, tokenType: "Bearer", user },
    };
  },
  logout: async (): Promise<ApiResponse<null>> => {
    await signOut(auth);
    return { success: true, message: "Signed out.", data: null };
  },
  getCurrentUser: async (): Promise<ApiResponse<User>> => {
    const user = await ensureCurrentUserProfile();
    return { success: true, data: user };
  },
  sendVerificationEmail: async (): Promise<void> => {
    const u = requireSignedIn();
    await sendEmailVerification(u);
  },
};

// ------------------------------------------------------------------
// Citizen Module
// ------------------------------------------------------------------
export const citizenAPI = {
  getDashboard: async (): Promise<ApiResponse<CitizenDashboardSummary>> => {
    const fbUser = requireSignedIn();
    const path = "reports";
    try {
      const q = query(
        collection(db, path),
        where("citizenId", "==", fbUser.uid),
        limit(100)
      );
      const snap = await getDocs(q);
      const reports = snap.docs
        .map((d) => mapReportDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const breakdown: Record<IssueStatus, number> = {
        SUBMITTED: 0,
        UNDER_REVIEW: 0,
        ASSIGNED: 0,
        IN_PROGRESS: 0,
        RESOLVED: 0,
        REJECTED: 0,
      };
      for (const r of reports) {
        breakdown[r.status] = (breakdown[r.status] || 0) + 1;
      }

      return {
        success: true,
        data: {
          totalReports: reports.length,
          submittedReports: breakdown.SUBMITTED,
          pendingReports: breakdown.SUBMITTED + breakdown.UNDER_REVIEW + breakdown.ASSIGNED,
          inProgressReports: breakdown.IN_PROGRESS,
          resolvedReports: breakdown.RESOLVED,
          rejectedReports: breakdown.REJECTED,
          statusBreakdown: breakdown,
          recentReports: reports.slice(0, 5),
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  getProfile: async (): Promise<ApiResponse<User>> => {
    const user = await ensureCurrentUserProfile();
    return { success: true, data: user };
  },
  updateProfile: async (payload: {
    name: string;
    email?: string;
    phone?: string;
  }): Promise<ApiResponse<User>> => userAPI.updateProfile({ name: payload.name, email: payload.email || "", phone: payload.phone }),
};

// ------------------------------------------------------------------
// Categories
// ------------------------------------------------------------------
export const categoryAPI = {
  getAll: async (onlyActive = false): Promise<ApiResponse<Category[]>> => {
    if (!auth.currentUser) {
      return { success: true, data: [] };
    }
    const path = "categories";
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      let list = snap.docs
        .map((d) => mapCategoryDoc(d.id, d.data()))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (onlyActive) list = list.filter((c) => c.isActive);
      return { success: true, data: list };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  create: async (payload: {
    name: string;
    description?: string;
    active?: boolean;
    isActive?: boolean;
  }): Promise<ApiResponse<Category>> => {
    ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const id = genId("cat_");
    const isActive = payload.isActive ?? payload.active ?? true;
    const cleanName = clip(payload.name, 80);
    try {
      await setDoc(doc(db, "categories", id), {
        name: cleanName,
        description: clip(payload.description, 300),
        isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLogEntry(actor, "CATEGORY_CREATED", `Created category "${cleanName}"`);
      const snap = await getDoc(doc(db, "categories", id));
      return {
        success: true,
        message: "Category created.",
        data: mapCategoryDoc(id, snap.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
    }
  },
  update: async (
    id: string,
    payload: { name?: string; description?: string; active?: boolean; isActive?: boolean }
  ): Promise<ApiResponse<Category>> => {
    ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `categories/${id}`;
    try {
      const refDoc = doc(db, "categories", id);
      const existing = await getDoc(refDoc);
      if (!existing.exists()) throw new Error("Category not found.");
      const data = existing.data();
      const nextName = clip(payload.name ?? data.name, 80);
      await updateDoc(refDoc, {
        name: nextName,
        description: clip(payload.description ?? data.description ?? "", 300),
        isActive: payload.isActive ?? payload.active ?? data.isActive ?? true,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLogEntry(actor, "CATEGORY_UPDATED", `Updated category "${nextName}"`);
      const updated = await getDoc(refDoc);
      return {
        success: true,
        message: "Category updated.",
        data: mapCategoryDoc(id, updated.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  delete: async (id: string): Promise<ApiResponse<void>> => {
    ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `categories/${id}`;
    try {
      const refDoc = doc(db, "categories", id);
      const existing = await getDoc(refDoc);
      const name = existing.exists() ? existing.data().name || id : id;
      await deleteDoc(refDoc);
      await writeAuditLogEntry(actor, "CATEGORY_DELETED", `Deleted category "${name}"`);
      return { success: true, message: "Category deleted.", data: undefined };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },
  toggleActive: async (id: string): Promise<ApiResponse<Category>> => {
    ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `categories/${id}`;
    try {
      const refDoc = doc(db, "categories", id);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) throw new Error("Category not found.");
      const prev = snap.data();
      const nextActive = !(prev.isActive !== false);
      await updateDoc(refDoc, { isActive: nextActive, updatedAt: serverTimestamp() });
      await writeAuditLogEntry(
        actor,
        "CATEGORY_UPDATED",
        `${nextActive ? "Activated" : "Deactivated"} category "${prev.name || id}"`
      );
      const updated = await getDoc(refDoc);
      return {
        success: true,
        message: `Category ${nextActive ? "enabled" : "disabled"}.`,
        data: mapCategoryDoc(id, updated.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  seedDefaults: async (): Promise<ApiResponse<number>> => {
    ensureVerifiedForWrite();
    const existingRes = await categoryAPI.getAll(false);
    const existingNames = new Set(existingRes.data.map((c) => c.name.toLowerCase()));
    const toCreate = ISSUE_CATEGORIES.filter((cat) => !existingNames.has(cat.name.toLowerCase()));
    if (toCreate.length === 0) {
      return { success: true, message: "All standard categories already exist.", data: 0 };
    }
    const batch = writeBatch(db);
    for (const cat of toCreate) {
      const id = `cat_${cat.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
      batch.set(doc(db, "categories", id), {
        name: cat.name,
        description: cat.description,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      return {
        success: true,
        message: `Added ${toCreate.length} standard categories.`,
        data: toCreate.length,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "categories");
    }
  },
};

// ------------------------------------------------------------------
// Reports / Issues
// ------------------------------------------------------------------
export const issueAPI = {
  getPublicIssues: async (_params?: {
    category?: string;
    limit?: number;
  }): Promise<ApiResponse<Issue[]>> => {
    // Zero-trust: report details & citizen locations are never exposed to unauthenticated callers
    return { success: true, data: [] };
  },
  getMyIssues: async (params?: {
    search?: string;
    category?: string;
    status?: string;
    priority?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<Issue[]> & { meta?: PaginationMeta }> => {
    const fbUser = requireSignedIn();
    const path = "reports";
    try {
      const q = query(
        collection(db, path),
        where("citizenId", "==", fbUser.uid),
        limit(100)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => mapReportDoc(d.id, d.data()));
      const paged = applyFilterSortPaginate(list, params);
      return { success: true, data: paged.data, meta: paged.meta };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  getIssues: async (): Promise<ApiResponse<Issue[]>> => {
    const res = await issueAPI.getMyIssues({ limit: 50 });
    return { success: true, data: res.data };
  },
  getById: async (id: string): Promise<ApiResponse<Issue>> => {
    requireSignedIn();
    const path = `reports/${id}`;
    try {
      const [reportSnap, historySnap, commentsSnap] = await Promise.all([
        getDoc(doc(db, "reports", id)),
        getDocs(query(collection(db, `reports/${id}/statusHistory`), limit(100))),
        getDocs(query(collection(db, `reports/${id}/comments`), limit(100))),
      ]);
      if (!reportSnap.exists()) {
        throw new Error("Report not found.");
      }

      const statusHistory: StatusHistory[] = historySnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            issueId: id,
            previousStatus: (data.previousStatus as IssueStatus) || null,
            oldStatus: (data.previousStatus as IssueStatus) || null,
            newStatus: data.newStatus as IssueStatus,
            note: data.note || "",
            remarks: data.note || "",
            changedBy: {
              id: data.changedById,
              name: data.changedByName || "User",
              email: "",
              role: (data.changedByRole as Role) || "CITIZEN",
            },
            createdAt: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      const comments: Comment[] = commentsSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            issueId: id,
            user: {
              id: data.userId,
              name: data.userName || "User",
              email: "",
              role: (data.userRole as Role) || "CITIZEN",
            },
            message: data.message || "",
            createdAt: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      return {
        success: true,
        data: mapReportDoc(reportSnap.id, reportSnap.data(), { statusHistory, comments }),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },
  create: async (payload: {
    title?: string;
    category: string;
    categoryId?: string;
    description: string;
    latitude: number;
    longitude: number;
    address: string;
    imageUrl?: string | null;
    priority?: Priority;
  }): Promise<ApiResponse<Issue>> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const reportId = genId("rep_");
    const historyId = genId("hst_");

    const title = clip(
      payload.title || `${payload.category} at ${payload.address.slice(0, 60)}`,
      140
    );

    const { latitude, longitude } = assertValidCoords(payload.latitude, payload.longitude);

    const normalizedImageUrl =
      payload.imageUrl && payload.imageUrl.trim()
        ? assertHttpsUrl(payload.imageUrl, "Report image URL")
        : null;

    const reportData: Record<string, any> = {
      citizenId: fbUser.uid,
      citizenName: clip(actor.name, 100) || "Citizen",
      title: title.length >= 3 ? title : "Infrastructure Report",
      category: clip(payload.category, 80),
      description: clip(payload.description, 2000),
      imageUrl: normalizedImageUrl,
      latitude,
      longitude,
      address: clip(payload.address, 300),
      status: "SUBMITTED",
      priority: payload.priority || "MEDIUM",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.categoryId) reportData.categoryId = clip(payload.categoryId, 128);

    try {
      await setDoc(doc(db, "reports", reportId), reportData);
      await setDoc(doc(db, `reports/${reportId}/statusHistory`, historyId), {
        reportId,
        previousStatus: "",
        newStatus: "SUBMITTED",
        changedById: fbUser.uid,
        changedByName: clip(actor.name, 100) || "Citizen",
        changedByRole: actor.role,
        note: "Report submitted by citizen.",
        createdAt: serverTimestamp(),
      });
      await createNotificationEntry({
        userId: fbUser.uid,
        reportId,
        title: "Report submitted",
        message: `Your ${reportData.category} report was received and is awaiting review.`,
        type: "STATUS_UPDATE",
      });
      const created = await issueAPI.getById(reportId);
      return { success: true, message: "Report submitted successfully.", data: created.data };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  },
  createWithImage: async (_formData: FormData): Promise<ApiResponse<Issue>> => {
    throw new Error("Submit reports directly via issueAPI.create with an optional HTTPS imageUrl (or null).");
  },
  update: async (
    id: string,
    payload: {
      title?: string;
      description?: string;
      category?: string;
      latitude?: number;
      longitude?: number;
      address?: string;
      imageUrl?: string | null;
    }
  ): Promise<ApiResponse<Issue>> => {
    ensureVerifiedForWrite();
    const path = `reports/${id}`;
    try {
      const updates: Record<string, any> = { updatedAt: serverTimestamp() };
      if (payload.title !== undefined) updates.title = clip(payload.title, 140);
      if (payload.description !== undefined) updates.description = clip(payload.description, 2000);
      if (payload.category !== undefined) updates.category = clip(payload.category, 80);
      if (payload.latitude !== undefined || payload.longitude !== undefined) {
        if (payload.latitude !== undefined && payload.longitude !== undefined) {
          const valid = assertValidCoords(payload.latitude, payload.longitude);
          updates.latitude = valid.latitude;
          updates.longitude = valid.longitude;
        } else {
          if (payload.latitude !== undefined) {
            const lat = Number(payload.latitude);
            if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
              throw new Error("Latitude must be between -90 and 90.");
            }
            updates.latitude = lat;
          }
          if (payload.longitude !== undefined) {
            const lng = Number(payload.longitude);
            if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
              throw new Error("Longitude must be between -180 and 180.");
            }
            updates.longitude = lng;
          }
        }
      }
      if (payload.address !== undefined) updates.address = clip(payload.address, 300);
      if (payload.imageUrl !== undefined) {
        updates.imageUrl =
          payload.imageUrl && payload.imageUrl.trim()
            ? assertHttpsUrl(payload.imageUrl, "Report image URL")
            : null;
      }
      await updateDoc(doc(db, "reports", id), updates);
      return await issueAPI.getById(id);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  delete: async (id: string): Promise<ApiResponse<void>> => {
    ensureVerifiedForWrite();
    const path = `reports/${id}`;
    try {
      await deleteDoc(doc(db, "reports", id));
      return { success: true, message: "Report deleted.", data: undefined };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },
  updateStatus: async (
    id: string,
    payload: {
      status: string;
      note?: string;
      remarks?: string;
      resolutionDescription?: string;
      resolutionRemarks?: string;
      resolutionImageUrl?: string;
    }
  ): Promise<ApiResponse<Issue>> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `reports/${id}`;
    try {
      const reportRef = doc(db, "reports", id);
      const snap = await getDoc(reportRef);
      if (!snap.exists()) throw new Error("Report not found.");
      const prev = snap.data();

      const prevStatus = (prev.status || "SUBMITTED") as IssueStatus;
      const nextStatus = payload.status as IssueStatus;

      if (actor.role !== "ADMIN") {
        const allowed = ALLOWED_TRANSITIONS[prevStatus] || [];
        if (!allowed.includes(nextStatus)) {
          throw new Error(
            `Invalid workflow transition from ${prevStatus.replace(/_/g, " ")} to ${nextStatus.replace(/_/g, " ")}.`
          );
        }
      }

      const updates: Record<string, any> = {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      };
      if (nextStatus === "RESOLVED") {
        updates.resolvedAt = serverTimestamp();
        const resText =
          payload.resolutionDescription || payload.resolutionRemarks || payload.remarks || payload.note;
        if (resText) updates.resolutionDescription = clip(resText, 2000);
        if (payload.resolutionImageUrl) {
          updates.resolutionImageUrl = assertHttpsUrl(
            payload.resolutionImageUrl,
            "Resolution image URL"
          );
        }
      } else if (nextStatus === "REJECTED") {
        const rejText = payload.remarks || payload.note;
        if (rejText) updates.resolutionDescription = clip(rejText, 2000);
      }

      await updateDoc(reportRef, updates);

      const note = clip(
        payload.note ||
          payload.remarks ||
          payload.resolutionRemarks ||
          `Status updated to ${nextStatus}`,
        1000
      );
      await setDoc(doc(db, `reports/${id}/statusHistory`, genId("hst_")), {
        reportId: id,
        previousStatus: prevStatus,
        newStatus: nextStatus,
        changedById: fbUser.uid,
        changedByName: clip(actor.name, 100),
        changedByRole: actor.role,
        note,
        createdAt: serverTimestamp(),
      });

      if (prev.citizenId) {
        const titleMap: Record<IssueStatus, string> = {
          SUBMITTED: "Report submitted",
          UNDER_REVIEW: "Report under review",
          ASSIGNED: "Report assigned to officer",
          IN_PROGRESS: "Work started on your report",
          RESOLVED: "Report resolved",
          REJECTED: "Report rejected",
        };
        await createNotificationEntry({
          userId: prev.citizenId,
          reportId: id,
          title: titleMap[nextStatus] || "Report status updated",
          message: `"${clip(prev.title, 80)}" is now ${nextStatus.replace(/_/g, " ")}.`,
          type: nextStatus === "RESOLVED" ? "RESOLUTION" : "STATUS_UPDATE",
        });
      }

      await writeAuditLogEntry(
        actor,
        "STATUS_UPDATED",
        `Changed status from ${prevStatus} to ${nextStatus}: ${note}`,
        { id, title: prev.title }
      );

      return await issueAPI.getById(id);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  claimIssue: async (id: string): Promise<ApiResponse<Issue>> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `reports/${id}`;
    try {
      const reportRef = doc(db, "reports", id);
      const snap = await getDoc(reportRef);
      if (!snap.exists()) throw new Error("Report not found.");
      const prev = snap.data();

      await updateDoc(reportRef, {
        assignedAuthorityId: fbUser.uid,
        assignedAuthorityName: clip(actor.name, 100),
        assignedAuthorityDepartment: clip(actor.department || "", 100),
        status: prev.status === "SUBMITTED" || prev.status === "UNDER_REVIEW" ? "ASSIGNED" : prev.status,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, `reports/${id}/statusHistory`, genId("hst_")), {
        reportId: id,
        previousStatus: prev.status || "",
        newStatus: prev.status === "SUBMITTED" || prev.status === "UNDER_REVIEW" ? "ASSIGNED" : prev.status,
        changedById: fbUser.uid,
        changedByName: clip(actor.name, 100),
        changedByRole: actor.role,
        note: `Claimed by ${actor.name}.`,
        createdAt: serverTimestamp(),
      });
      if (prev.citizenId) {
        await createNotificationEntry({
          userId: prev.citizenId,
          reportId: id,
          title: "Officer assigned",
          message: `${actor.name} has claimed your report "${clip(prev.title, 80)}".`,
          type: "ASSIGNMENT",
        });
      }
      return await issueAPI.getById(id);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  claim: async (id: string): Promise<ApiResponse<Issue>> => issueAPI.claimIssue(id),
  updatePriority: async (
    id: string,
    priority: Priority,
    remarks?: string
  ): Promise<ApiResponse<Issue>> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `reports/${id}`;
    try {
      const reportRef = doc(db, "reports", id);
      const snap = await getDoc(reportRef);
      if (!snap.exists()) throw new Error("Report not found.");
      const prev = snap.data();

      await updateDoc(reportRef, {
        priority,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, `reports/${id}/statusHistory`, genId("hst_")), {
        reportId: id,
        previousStatus: prev.status || "",
        newStatus: prev.status || "SUBMITTED",
        changedById: fbUser.uid,
        changedByName: clip(actor.name, 100),
        changedByRole: actor.role,
        note: clip(remarks || `Priority updated from ${prev.priority} to ${priority}.`, 1000),
        createdAt: serverTimestamp(),
      });
      await writeAuditLogEntry(
        actor,
        "PRIORITY_UPDATED",
        `Changed priority from ${prev.priority} to ${priority}`,
        { id, title: prev.title }
      );
      return await issueAPI.getById(id);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  addComment: async (issueId: string, message: string): Promise<ApiResponse<Comment>> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const commentId = genId("cmt_");
    const path = `reports/${issueId}/comments/${commentId}`;
    try {
      const reportSnap = await getDoc(doc(db, "reports", issueId));
      if (!reportSnap.exists()) throw new Error("Report not found.");
      const report = reportSnap.data();

      await setDoc(doc(db, `reports/${issueId}/comments`, commentId), {
        reportId: issueId,
        userId: fbUser.uid,
        userName: clip(actor.name, 100),
        userRole: actor.role,
        message: clip(message, 1000),
        createdAt: serverTimestamp(),
      });

      if (report.citizenId && report.citizenId !== fbUser.uid) {
        await createNotificationEntry({
          userId: report.citizenId,
          reportId: issueId,
          title: "New remark on your report",
          message: `${actor.name}: ${clip(message, 180)}`,
          type: "COMMENT",
        });
      }

      return {
        success: true,
        message: "Comment posted.",
        data: {
          id: commentId,
          issueId,
          user: { id: actor.id, name: actor.name, email: "", role: actor.role },
          message: clip(message, 1000),
          createdAt: new Date().toISOString(),
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },
};

// ------------------------------------------------------------------
// Authority Module
// ------------------------------------------------------------------
export const authorityAPI = {
  getStats: async (): Promise<ApiResponse<AuthorityStats>> => {
    const fbUser = requireSignedIn();
    const actor = await ensureCurrentUserProfile();
    const path = "reports";
    try {
      const snap = await getDocs(query(collection(db, path), limit(300)));
      const all = snap.docs.map((d) => mapReportDoc(d.id, d.data()));
      const relevant =
        actor.role === "ADMIN"
          ? all
          : all.filter((i) => i.assignedAuthorityId === fbUser.uid || !i.assignedAuthorityId);
      const assignedList = relevant.filter((i) => Boolean(i.assignedAuthorityId));

      const categoryBreakdown: Record<string, number> = {};
      const priorityBreakdown: Record<string, number> = {};
      for (const r of relevant) {
        categoryBreakdown[r.category] = (categoryBreakdown[r.category] || 0) + 1;
        priorityBreakdown[r.priority] = (priorityBreakdown[r.priority] || 0) + 1;
      }

      const overdueMs = Date.now() - 48 * 60 * 60 * 1000;
      const overdueHighPriority = relevant.filter(
        (i) =>
          (i.priority === "HIGH" || i.priority === "CRITICAL") &&
          i.status !== "RESOLVED" &&
          i.status !== "REJECTED" &&
          new Date(i.createdAt).getTime() < overdueMs
      ).length;

      return {
        success: true,
        data: {
          totalIssues: relevant.length,
          totalAssigned: assignedList.length,
          submitted: relevant.filter((i) => i.status === "SUBMITTED").length,
          pendingReview: relevant.filter((i) => i.status === "UNDER_REVIEW").length,
          assigned: relevant.filter((i) => i.status === "ASSIGNED").length,
          inProgress: relevant.filter((i) => i.status === "IN_PROGRESS").length,
          resolved: relevant.filter((i) => i.status === "RESOLVED").length,
          rejected: relevant.filter((i) => i.status === "REJECTED").length,
          highPriority: relevant.filter((i) => i.priority === "HIGH").length,
          criticalPriority: relevant.filter((i) => i.priority === "CRITICAL").length,
          overdueHighPriority,
          categoryBreakdown,
          priorityBreakdown,
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  getAssignedIssues: async (params?: {
    search?: string;
    category?: string;
    status?: string;
    priority?: string;
    dateFrom?: string;
    dateTo?: string;
    sort?: string;
    order?: "asc" | "desc";
    page?: number;
    limit?: number;
  }): Promise<{ success: boolean; data: Issue[]; meta: PaginationMeta }> => {
    const fbUser = requireSignedIn();
    const actor = await ensureCurrentUserProfile();
    const path = "reports";
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const all = snap.docs.map((d) => mapReportDoc(d.id, d.data()));
      const visible =
        actor.role === "ADMIN"
          ? all
          : all.filter((i) => i.assignedAuthorityId === fbUser.uid || !i.assignedAuthorityId);
      const paged = applyFilterSortPaginate(visible, params);
      return { success: true, data: paged.data, meta: paged.meta };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
};

// ------------------------------------------------------------------
// Admin Module
// ------------------------------------------------------------------
export const adminAPI = {
  getAllIssues: async (params?: {
    search?: string;
    category?: string;
    status?: string;
    priority?: string;
    dateFrom?: string;
    dateTo?: string;
    sort?: string;
    order?: "asc" | "desc";
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<Issue[]> & { meta?: PaginationMeta }> => {
    requireSignedIn();
    const path = "reports";
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const all = snap.docs.map((d) => mapReportDoc(d.id, d.data()));
      const paged = applyFilterSortPaginate(all, params);
      return { success: true, data: paged.data, meta: paged.meta };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  assignIssue: async (
    issueId: string,
    authorityId: string,
    remarks?: string
  ): Promise<ApiResponse<Issue>> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    const path = `reports/${issueId}`;
    try {
      const [reportSnap, authSnap] = await Promise.all([
        getDoc(doc(db, "reports", issueId)),
        getDoc(doc(db, "authorities", authorityId)),
      ]);
      if (!reportSnap.exists()) throw new Error("Report not found.");
      const prev = reportSnap.data();
      const authData = authSnap.exists() ? authSnap.data() : { name: "Authority Officer", department: "" };

      const nextStatus: IssueStatus =
        prev.status === "SUBMITTED" || prev.status === "UNDER_REVIEW" ? "ASSIGNED" : prev.status;

      await updateDoc(doc(db, "reports", issueId), {
        assignedAuthorityId: authorityId,
        assignedAuthorityName: clip(authData.name, 100),
        assignedAuthorityDepartment: clip(authData.department || "", 100),
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, `reports/${issueId}/statusHistory`, genId("hst_")), {
        reportId: issueId,
        previousStatus: prev.status || "",
        newStatus: nextStatus,
        changedById: fbUser.uid,
        changedByName: clip(actor.name, 100),
        changedByRole: actor.role,
        note: clip(remarks || `Assigned to ${authData.name}.`, 1000),
        createdAt: serverTimestamp(),
      });

      await Promise.all([
        createNotificationEntry({
          userId: authorityId,
          reportId: issueId,
          title: "New report assigned",
          message: `You were assigned "${clip(prev.title, 80)}".`,
          type: "ASSIGNMENT",
        }),
        prev.citizenId
          ? createNotificationEntry({
              userId: prev.citizenId,
              reportId: issueId,
              title: "Report assigned",
              message: `Your report "${clip(prev.title, 80)}" was assigned to ${authData.name}.`,
              type: "ASSIGNMENT",
            })
          : Promise.resolve(),
      ]);

      await writeAuditLogEntry(
        actor,
        "ISSUE_ASSIGNED",
        `Assigned report to ${authData.name}`,
        { id: issueId, title: prev.title }
      );

      return await issueAPI.getById(issueId);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  getStats: async (): Promise<ApiResponse<DashboardStats>> => {
    requireSignedIn();
    try {
      const [reportsSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, "reports"), limit(300))),
        getDocs(query(collection(db, "users"), limit(300))),
      ]);
      const reports = reportsSnap.docs.map((d) => d.data());
      const users = usersSnap.docs.map((d) => d.data());

      const issuesByCategory: Record<string, number> = {};
      let submittedIssues = 0;
      let underReviewIssues = 0;
      let assignedIssues = 0;
      let inProgressIssues = 0;
      let resolvedIssues = 0;
      let rejectedIssues = 0;
      let highPriorityIssues = 0;
      let criticalIssues = 0;

      for (const r of reports) {
        const cat = r.category || "Other";
        issuesByCategory[cat] = (issuesByCategory[cat] || 0) + 1;
        switch (r.status) {
          case "SUBMITTED": submittedIssues++; break;
          case "UNDER_REVIEW": underReviewIssues++; break;
          case "ASSIGNED": assignedIssues++; break;
          case "IN_PROGRESS": inProgressIssues++; break;
          case "RESOLVED": resolvedIssues++; break;
          case "REJECTED": rejectedIssues++; break;
        }
        if (r.priority === "HIGH") highPriorityIssues++;
        if (r.priority === "CRITICAL") criticalIssues++;
      }

      return {
        success: true,
        data: {
          totalIssues: reports.length,
          submittedIssues,
          underReviewIssues,
          assignedIssues,
          inProgressIssues,
          resolvedIssues,
          rejectedIssues,
          highPriorityIssues,
          criticalIssues,
          totalCitizens: users.filter((u) => u.role === "CITIZEN").length,
          totalAuthorities: users.filter((u) => u.role === "AUTHORITY").length,
          totalAdmins: users.filter((u) => u.role === "ADMIN").length,
          issuesByCategory,
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "reports");
    }
  },
  getAnalytics: async (): Promise<ApiResponse<AdminAnalytics>> => {
    requireSignedIn();
    try {
      const [reportsSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, "reports"), limit(300))),
        getDocs(query(collection(db, "users"), limit(300))),
      ]);
      const reports = reportsSnap.docs.map((d) => mapReportDoc(d.id, d.data()));
      const authorities = usersSnap.docs
        .map((d) => mapUserDoc(d.id, d.data()))
        .filter((u) => u.role === "AUTHORITY");

      const total = reports.length;
      const resolvedList = reports.filter((r) => r.status === "RESOLVED");
      const pendingIssues = reports.filter(
        (r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW" || r.status === "ASSIGNED"
      ).length;
      const inProgressIssues = reports.filter((r) => r.status === "IN_PROGRESS").length;
      const rejectedIssues = reports.filter((r) => r.status === "REJECTED").length;

      let totalHours = 0;
      let timedCount = 0;
      for (const r of resolvedList) {
        if (r.resolvedAt) {
          const diff = new Date(r.resolvedAt).getTime() - new Date(r.createdAt).getTime();
          if (diff > 0) {
            totalHours += diff / (1000 * 60 * 60);
            timedCount++;
          }
        }
      }
      const avgHours = timedCount > 0 ? Math.round((totalHours / timedCount) * 10) / 10 : 0;

      const catMap = new Map<string, number>();
      const statusMap = new Map<string, number>();
      const priorityMap = new Map<string, number>();
      const monthMap = new Map<string, { submitted: number; resolved: number }>();

      for (const r of reports) {
        catMap.set(r.category, (catMap.get(r.category) || 0) + 1);
        statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1);
        priorityMap.set(r.priority, (priorityMap.get(r.priority) || 0) + 1);
        const m = new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
        const entry = monthMap.get(m) || { submitted: 0, resolved: 0 };
        entry.submitted++;
        if (r.status === "RESOLVED") entry.resolved++;
        monthMap.set(m, entry);
      }

      const statusColors: Record<string, string> = {
        SUBMITTED: "#f59e0b",
        UNDER_REVIEW: "#7c3aed",
        ASSIGNED: "#2563eb",
        IN_PROGRESS: "#4f46e5",
        RESOLVED: "#059669",
        REJECTED: "#e11d48",
      };
      const priorityColors: Record<string, string> = {
        LOW: "#64748b",
        MEDIUM: "#0284c7",
        HIGH: "#d97706",
        CRITICAL: "#dc2626",
      };

      return {
        success: true,
        data: {
          totalIssues: total,
          resolvedIssues: resolvedList.length,
          pendingIssues,
          inProgressIssues,
          rejectedIssues,
          avgResolutionTimeHours: avgHours,
          avgResolutionTimeDays: avgHours > 0 ? `${(avgHours / 24).toFixed(1)}d` : "0d",
          reportsByCategory: Array.from(catMap.entries()).map(([name, count]) => ({
            name,
            count,
            percentage: total > 0 ? Math.round((count / total) * 100) : 0,
          })),
          reportsByStatus: Array.from(statusMap.entries()).map(([status, count]) => ({
            status,
            count,
            color: statusColors[status] || "#64748b",
          })),
          reportsByPriority: Array.from(priorityMap.entries()).map(([priority, count]) => ({
            priority,
            count,
            color: priorityColors[priority] || "#64748b",
          })),
          monthlyTrend: Array.from(monthMap.entries()).map(([month, v]) => ({
            month,
            submitted: v.submitted,
            resolved: v.resolved,
          })),
          authoritiesPerformance: authorities.map((authUser) => {
            const mine = reports.filter((r) => r.assignedAuthorityId === authUser.id);
            return {
              id: authUser.id,
              name: authUser.name,
              email: authUser.email,
              assignedCount: mine.length,
              inProgressCount: mine.filter((r) => r.status === "IN_PROGRESS").length,
              resolvedCount: mine.filter((r) => r.status === "RESOLVED").length,
              active: authUser.isActive,
            };
          }),
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "reports");
    }
  },
  getAuditLogs: async (): Promise<ApiResponse<AuditLog[]>> => {
    requireSignedIn();
    const path = "auditLogs";
    try {
      const snap = await getDocs(query(collection(db, path), limit(150)));
      const logs: AuditLog[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            userName: data.userName || "Staff",
            userRole: (data.userRole as Role) || "ADMIN",
            action: data.action || "",
            issueId: data.reportId || null,
            issueTitle: data.reportTitle || null,
            details: data.details || "",
            timestamp: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return { success: true, data: logs };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  getPublicStats: async (): Promise<
    ApiResponse<{
      totalIssues: number;
      resolvedIssues: number;
      inProgressIssues: number;
      totalCitizens: number;
    }>
  > => ({
    success: true,
    data: { totalIssues: 0, resolvedIssues: 0, inProgressIssues: 0, totalCitizens: 0 },
  }),
  getAllUsers: async (): Promise<ApiResponse<User[]>> => {
    requireSignedIn();
    const path = "users";
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const users = snap.docs
        .map((d) => mapUserDoc(d.id, d.data()))
        .sort((a, b) => a.name.localeCompare(b.name));
      return { success: true, data: users };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  getAuthorities: async (): Promise<
    ApiResponse<
      (User & {
        assignedCount: number;
        pendingCount: number;
        inProgressCount: number;
        resolvedCount: number;
      })[]
    >
  > => {
    requireSignedIn();
    try {
      const [usersSnap, reportsSnap] = await Promise.all([
        getDocs(query(collection(db, "users"), limit(200))),
        getDocs(query(collection(db, "reports"), limit(300))),
      ]);
      const reports = reportsSnap.docs.map((d) => d.data());
      const authorities = usersSnap.docs
        .map((d) => mapUserDoc(d.id, d.data()))
        .filter((u) => u.role === "AUTHORITY")
        .map((authUser) => {
          const mine = reports.filter((r) => r.assignedAuthorityId === authUser.id);
          return {
            ...authUser,
            assignedCount: mine.length,
            pendingCount: mine.filter(
              (r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW" || r.status === "ASSIGNED"
            ).length,
            inProgressCount: mine.filter((r) => r.status === "IN_PROGRESS").length,
            resolvedCount: mine.filter((r) => r.status === "RESOLVED").length,
          };
        });
      return { success: true, data: authorities };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "users");
    }
  },
  createUser: async (payload: {
    name: string;
    email: string;
    phone?: string;
    department?: string;
    serviceArea?: string;
    password: string;
    role: Role;
  }): Promise<ApiResponse<User>> => {
    const actor = await ensureCurrentUserProfile();
    ensureVerifiedForWrite();
    if (actor.role !== "ADMIN") {
      throw new Error("Only administrators can register staff accounts.");
    }

    const cleanName = clip(payload.name, 100);
    const cleanEmail = clip(payload.email.toLowerCase(), 180);
    const cleanPhone = clip(payload.phone, 30);
    const cleanDept = clip(payload.department, 100);
    const cleanArea = clip(payload.serviceArea, 120);
    if (cleanName.length < 2) throw new Error("Full name must be at least 2 characters.");
    if (!cleanEmail || !cleanEmail.includes("@")) throw new Error("A valid email address is required.");
    if (!payload.password || payload.password.length < 8) {
      throw new Error("Initial password must be at least 8 characters.");
    }

    // Use a secondary Firebase app instance so the signed-in Admin session is never replaced
    const secondary = initializeApp(firebaseConfig, `admin-create-${Date.now()}`);
    const secondaryAuth = getAuth(secondary);
    let newUid = "";
    try {
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        cleanEmail,
        payload.password
      );
      newUid = cred.user.uid;
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // ignore throttling
      }
      await signOut(secondaryAuth);
    } finally {
      await deleteApp(secondary);
    }

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "users", newUid), {
        id: newUid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        department: cleanDept,
        serviceArea: cleanArea,
        role: payload.role,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (payload.role === "AUTHORITY") {
        batch.set(doc(db, "authorities", newUid), {
          userId: newUid,
          name: cleanName,
          department: cleanDept,
          serviceArea: cleanArea,
          active: true,
          createdAt: serverTimestamp(),
        });
      }
      if (payload.role === "ADMIN") {
        batch.set(doc(db, "admins", newUid), {
          userId: newUid,
          name: cleanName,
          active: true,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await writeAuditLogEntry(
        actor,
        "USER_CREATED",
        `Created ${payload.role} account for ${cleanEmail}${cleanDept ? ` (${cleanDept})` : ""}${cleanArea ? ` — ${cleanArea}` : ""}`
      );
      const snap = await getDoc(doc(db, "users", newUid));
      return {
        success: true,
        message: `${payload.role} account created.`,
        data: mapUserDoc(newUid, snap.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${newUid}`);
    }
  },
  createAuthority: async (payload: {
    name: string;
    email: string;
    phone?: string;
    department?: string;
    serviceArea?: string;
    password: string;
  }): Promise<ApiResponse<User>> =>
    adminAPI.createUser({ ...payload, role: "AUTHORITY" }),
  promoteToAuthority: async (
    userId: string,
    payload: {
      name: string;
      phone?: string;
      department?: string;
      serviceArea?: string;
    }
  ): Promise<ApiResponse<User>> => {
    const actor = await ensureCurrentUserProfile();
    ensureVerifiedForWrite();
    if (actor.role !== "ADMIN") {
      throw new Error("Only administrators can promote users to Authority.");
    }
    const path = `users/${userId}`;
    try {
      const refDoc = doc(db, "users", userId);
      const authMarkerRef = doc(db, "authorities", userId);
      const adminMarkerRef = doc(db, "admins", userId);
      const [snap, authMarkerSnap, adminMarkerSnap] = await Promise.all([
        getDoc(refDoc),
        getDoc(authMarkerRef),
        getDoc(adminMarkerRef),
      ]);
      if (!snap.exists()) throw new Error("User account not found.");
      const prev = snap.data();

      if (prev.role === "ADMIN") {
        const adminsSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "ADMIN"))
        );
        const activeAdmins = adminsSnap.docs.filter((d) => d.data().isActive !== false);
        if (activeAdmins.length <= 1) {
          throw new Error("Cannot demote the last active administrator account.");
        }
      }

      const cleanName = clip(payload.name || prev.name, 100);
      const cleanPhone = clip(payload.phone ?? prev.phone, 30);
      const cleanDept = clip(payload.department, 100);
      const cleanArea = clip(payload.serviceArea, 120);
      if (cleanName.length < 2) throw new Error("Authority name must be at least 2 characters.");

      const batch = writeBatch(db);
      batch.update(refDoc, {
        name: cleanName,
        phone: cleanPhone,
        department: cleanDept,
        serviceArea: cleanArea,
        role: "AUTHORITY",
        isActive: true,
        updatedAt: serverTimestamp(),
      });
      if (authMarkerSnap.exists()) {
        batch.update(authMarkerRef, {
          name: cleanName,
          department: cleanDept,
          serviceArea: cleanArea,
          active: true,
        });
      } else {
        batch.set(authMarkerRef, {
          userId,
          name: cleanName,
          department: cleanDept,
          serviceArea: cleanArea,
          active: true,
          createdAt: serverTimestamp(),
        });
      }
      if (adminMarkerSnap.exists()) {
        batch.delete(adminMarkerRef);
      }
      await batch.commit();

      await writeAuditLogEntry(
        actor,
        "AUTHORITY_PROMOTED",
        `Promoted ${prev.email || cleanName} to AUTHORITY (dept: ${cleanDept || "General"}, area: ${cleanArea || "Unassigned"})`
      );
      const updated = await getDoc(refDoc);
      return {
        success: true,
        message: `${cleanName} has been promoted to Authority.`,
        data: mapUserDoc(userId, updated.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  updateAuthority: async (
    userId: string,
    payload: { name: string; phone?: string; department?: string; serviceArea?: string }
  ): Promise<ApiResponse<User>> => {
    const actor = await ensureCurrentUserProfile();
    ensureVerifiedForWrite();
    if (actor.role !== "ADMIN") {
      throw new Error("Only administrators can update authority details.");
    }
    const path = `users/${userId}`;
    try {
      const refDoc = doc(db, "users", userId);
      const authMarkerRef = doc(db, "authorities", userId);
      const [snap, authMarkerSnap] = await Promise.all([getDoc(refDoc), getDoc(authMarkerRef)]);
      if (!snap.exists()) throw new Error("Authority account not found.");
      const prev = snap.data();

      const cleanName = clip(payload.name, 100);
      const cleanPhone = clip(payload.phone, 30);
      const cleanDept = clip(payload.department, 100);
      const cleanArea = clip(payload.serviceArea, 120);
      if (cleanName.length < 2) throw new Error("Officer name must be at least 2 characters.");

      const batch = writeBatch(db);
      batch.update(refDoc, {
        name: cleanName,
        phone: cleanPhone,
        department: cleanDept,
        serviceArea: cleanArea,
        updatedAt: serverTimestamp(),
      });
      if (prev.role === "AUTHORITY") {
        if (authMarkerSnap.exists()) {
          batch.update(authMarkerRef, {
            name: cleanName,
            department: cleanDept,
            serviceArea: cleanArea,
            active: prev.isActive !== false,
          });
        } else {
          batch.set(authMarkerRef, {
            userId,
            name: cleanName,
            department: cleanDept,
            serviceArea: cleanArea,
            active: prev.isActive !== false,
            createdAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();

      await writeAuditLogEntry(
        actor,
        "AUTHORITY_UPDATED",
        `Updated authority details for ${prev.email || cleanName} (dept: ${cleanDept || "General"}, area: ${cleanArea || "Unassigned"})`
      );
      const updated = await getDoc(refDoc);
      return {
        success: true,
        message: "Authority account updated.",
        data: mapUserDoc(userId, updated.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  toggleUserStatus: async (userId: string): Promise<ApiResponse<User>> => {
    const actor = await ensureCurrentUserProfile();
    ensureVerifiedForWrite();
    if (actor.role !== "ADMIN") {
      throw new Error("Only administrators can activate or deactivate accounts.");
    }
    if (userId === actor.id) {
      throw new Error("You cannot deactivate your own account.");
    }
    const path = `users/${userId}`;
    try {
      const refDoc = doc(db, "users", userId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) throw new Error("User not found.");
      const prev = snap.data();
      const nextActive = !(prev.isActive !== false);

      if (!nextActive && prev.role === "ADMIN") {
        const adminsSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "ADMIN"))
        );
        const activeAdmins = adminsSnap.docs.filter((d) => d.data().isActive !== false);
        if (activeAdmins.length <= 1) {
          throw new Error("Cannot deactivate the last active administrator account.");
        }
      }

      const batch = writeBatch(db);
      batch.update(refDoc, { isActive: nextActive, updatedAt: serverTimestamp() });
      if (prev.role === "AUTHORITY") {
        const markerRef = doc(db, "authorities", userId);
        const markerSnap = await getDoc(markerRef);
        if (markerSnap.exists()) {
          batch.update(markerRef, { active: nextActive });
        } else {
          batch.set(markerRef, {
            userId,
            name: clip(prev.name || "Officer", 100),
            department: clip(prev.department || "", 100),
            serviceArea: clip(prev.serviceArea || "", 120),
            active: nextActive,
            createdAt: serverTimestamp(),
          });
        }
      } else if (prev.role === "ADMIN") {
        const markerRef = doc(db, "admins", userId);
        const markerSnap = await getDoc(markerRef);
        if (markerSnap.exists()) {
          batch.update(markerRef, { active: nextActive });
        } else {
          batch.set(markerRef, {
            userId,
            name: clip(prev.name || "Admin", 100),
            active: nextActive,
            createdAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();

      await writeAuditLogEntry(
        actor,
        "USER_STATUS_CHANGED",
        `Set account status for ${prev.email} to ${nextActive ? "active" : "disabled"}`
      );
      const updated = await getDoc(refDoc);
      return {
        success: true,
        message: `Account ${nextActive ? "activated" : "deactivated"}.`,
        data: mapUserDoc(userId, updated.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  updateUserRole: async (userId: string, role: Role): Promise<ApiResponse<User>> => {
    const actor = await ensureCurrentUserProfile();
    ensureVerifiedForWrite();
    if (actor.role !== "ADMIN") {
      throw new Error("Only administrators can change user roles.");
    }
    const path = `users/${userId}`;
    try {
      const refDoc = doc(db, "users", userId);
      const authMarkerRef = doc(db, "authorities", userId);
      const adminMarkerRef = doc(db, "admins", userId);
      const [snap, authMarkerSnap, adminMarkerSnap] = await Promise.all([
        getDoc(refDoc),
        getDoc(authMarkerRef),
        getDoc(adminMarkerRef),
      ]);
      if (!snap.exists()) throw new Error("User not found.");
      const prev = snap.data();

      if (prev.role === "ADMIN" && role !== "ADMIN") {
        const adminsSnap = await getDocs(
          query(collection(db, "users"), where("role", "==", "ADMIN"))
        );
        const activeAdmins = adminsSnap.docs.filter((d) => d.data().isActive !== false);
        if (activeAdmins.length <= 1) {
          throw new Error("Cannot demote the last active administrator account.");
        }
      }

      const cleanName = clip(prev.name || (role === "ADMIN" ? "Admin" : "Officer"), 100);
      const safeName = cleanName.length >= 2 ? cleanName : "Staff";
      const batch = writeBatch(db);
      batch.update(refDoc, { role, updatedAt: serverTimestamp() });
      if (role === "AUTHORITY") {
        if (authMarkerSnap.exists()) {
          batch.update(authMarkerRef, {
            name: safeName,
            department: clip(prev.department || "", 100),
            serviceArea: clip(prev.serviceArea || "", 120),
            active: prev.isActive !== false,
          });
        } else {
          batch.set(authMarkerRef, {
            userId,
            name: safeName,
            department: clip(prev.department || "", 100),
            serviceArea: clip(prev.serviceArea || "", 120),
            active: prev.isActive !== false,
            createdAt: serverTimestamp(),
          });
        }
        if (adminMarkerSnap.exists()) batch.delete(adminMarkerRef);
      } else if (role === "ADMIN") {
        if (adminMarkerSnap.exists()) {
          batch.update(adminMarkerRef, {
            name: safeName,
            active: prev.isActive !== false,
          });
        } else {
          batch.set(adminMarkerRef, {
            userId,
            name: safeName,
            active: prev.isActive !== false,
            createdAt: serverTimestamp(),
          });
        }
        if (authMarkerSnap.exists()) batch.delete(authMarkerRef);
      } else {
        if (authMarkerSnap.exists()) batch.delete(authMarkerRef);
        if (adminMarkerSnap.exists()) batch.delete(adminMarkerRef);
      }
      await batch.commit();

      await writeAuditLogEntry(
        actor,
        "USER_ROLE_CHANGED",
        `Updated role for ${prev.email} from ${prev.role} to ${role}`
      );
      const updated = await getDoc(refDoc);
      return {
        success: true,
        message: `User role updated to ${role}.`,
        data: mapUserDoc(userId, updated.data() || {}),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
};

// ------------------------------------------------------------------
// User Profile & Password
// ------------------------------------------------------------------
export const userAPI = {
  updateProfile: async (payload: {
    name: string;
    email?: string;
    phone?: string;
  }): Promise<ApiResponse<User>> => {
    const fbUser = requireSignedIn();
    const path = `users/${fbUser.uid}`;
    try {
      await updateDoc(doc(db, "users", fbUser.uid), {
        name: clip(payload.name, 100),
        phone: clip(payload.phone, 30),
        updatedAt: serverTimestamp(),
      });
      await updateAuthProfile(fbUser, { displayName: clip(payload.name, 100) });
      const updated = await fetchUserProfileDoc(fbUser.uid);
      return { success: true, message: "Profile updated.", data: updated! };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  changePassword: async (payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiResponse<void>> => {
    const fbUser = requireSignedIn();
    if (!fbUser.email) throw new Error("Password change is only available for email/password accounts.");
    const cred = EmailAuthProvider.credential(fbUser.email, payload.currentPassword);
    await reauthenticateWithCredential(fbUser, cred);
    await updatePassword(fbUser, payload.newPassword);
    return { success: true, message: "Password updated successfully.", data: undefined };
  },
};

// ------------------------------------------------------------------
// Firebase Storage Image Upload
// ------------------------------------------------------------------
export const uploadAPI = {
  uploadImage: async (
    file: File,
    purpose: "issue" | "resolution" = "issue",
    reportId?: string
  ): Promise<string> => {
    const fbUser = ensureVerifiedForWrite();
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error("Only JPEG, PNG, and WEBP images are allowed.");
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new Error("Image file must be 5 MB or smaller.");
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
    const folder =
      purpose === "resolution" && reportId
        ? `resolutions/${reportId}`
        : `reports/${fbUser.uid}`;
    const storageRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
    try {
      const snapshot = await uploadBytes(storageRef, file, { contentType: file.type });
      return await getDownloadURL(snapshot.ref);
    } catch (err) {
      throw new Error(
        formatFirebaseErrorMessage(
          err,
          "Firebase Storage upload failed. Make sure Firebase Storage is enabled in your Firebase Console."
        )
      );
    }
  },
};

// ------------------------------------------------------------------
// Notifications (Cloud Firestore, real-time)
// ------------------------------------------------------------------
export const notificationAPI = {
  getMyNotifications: async (): Promise<NotificationItem[]> => {
    const fbUser = requireSignedIn();
    const path = "notifications";
    try {
      const q = query(collection(db, path), where("userId", "==", fbUser.uid), limit(50));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            reportId: data.reportId || null,
            title: data.title || "",
            message: data.message || "",
            type: (data.type as NotificationItem["type"]) || "SYSTEM",
            isRead: Boolean(data.isRead),
            createdAt: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  subscribeMyNotifications: (
    userId: string,
    onUpdate: (items: NotificationItem[]) => void,
    onError: (err: unknown) => void
  ) => {
    const path = "notifications";
    const q = query(collection(db, path), where("userId", "==", userId), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              reportId: data.reportId || null,
              title: data.title || "",
              message: data.message || "",
              type: (data.type as NotificationItem["type"]) || "SYSTEM",
              isRead: Boolean(data.isRead),
              createdAt: toIso(data.createdAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onUpdate(items);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (wrapped) {
          onError(wrapped);
        }
      }
    );
  },
  markAsRead: async (id: string): Promise<void> => {
    ensureVerifiedForWrite();
    const path = `notifications/${id}`;
    try {
      await updateDoc(doc(db, "notifications", id), { isRead: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },
  markAllAsRead: async (ids: string[]): Promise<void> => {
    ensureVerifiedForWrite();
    if (ids.length === 0) return;
    const batch = writeBatch(db);
    ids.forEach((id) => batch.update(doc(db, "notifications", id), { isRead: true }));
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, "notifications");
    }
  },
  deleteNotification: async (id: string): Promise<void> => {
    ensureVerifiedForWrite();
    const path = `notifications/${id}`;
    try {
      await deleteDoc(doc(db, "notifications", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },
};

// ------------------------------------------------------------------
// Citizen Feedback (Cloud Firestore)
// ------------------------------------------------------------------
export const feedbackAPI = {
  getForReport: async (reportId: string): Promise<FeedbackItem[]> => {
    const fbUser = requireSignedIn();
    const path = "feedback";
    try {
      const q = query(
        collection(db, path),
        where("reportId", "==", reportId),
        where("citizenId", "==", fbUser.uid),
        limit(10)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          reportId: data.reportId,
          citizenId: data.citizenId,
          citizenName: data.citizenName || "Citizen",
          rating: Number(data.rating || 5),
          comment: data.comment || "",
          createdAt: toIso(data.createdAt),
        };
      });
    } catch {
      return [];
    }
  },
  getAllFeedback: async (): Promise<{
    items: FeedbackItem[];
    averageRating: number;
    totalCount: number;
    ratingCounts: Record<number, number>;
  }> => {
    requireSignedIn();
    const path = "feedback";
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const items: FeedbackItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reportId: data.reportId,
            citizenId: data.citizenId,
            citizenName: data.citizenName || "Citizen",
            rating: Number(data.rating || 5),
            comment: data.comment || "",
            createdAt: toIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      let totalStars = 0;
      for (const item of items) {
        const clamped = Math.min(5, Math.max(1, Math.round(item.rating)));
        ratingCounts[clamped] = (ratingCounts[clamped] || 0) + 1;
        totalStars += clamped;
      }
      const averageRating = items.length > 0 ? Math.round((totalStars / items.length) * 10) / 10 : 0;

      return { items, averageRating, totalCount: items.length, ratingCounts };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },
  submitFeedback: async (payload: {
    reportId: string;
    rating: number;
    comment?: string;
  }): Promise<FeedbackItem> => {
    const fbUser = ensureVerifiedForWrite();
    const actor = await ensureCurrentUserProfile();
    // Deterministic doc ID matches firestore.rules anti-duplicate rule: reportId_citizenId
    const id = `${payload.reportId}_${fbUser.uid}`;
    const path = `feedback/${id}`;
    const rating = Math.min(5, Math.max(1, Math.round(payload.rating)));
    try {
      const existing = await getDoc(doc(db, "feedback", id));
      if (existing.exists()) {
        throw new Error("You have already submitted feedback for this report.");
      }

      await setDoc(doc(db, "feedback", id), {
        reportId: payload.reportId,
        citizenId: fbUser.uid,
        citizenName: clip(actor.name, 100),
        rating,
        comment: clip(payload.comment, 1000),
        createdAt: serverTimestamp(),
      });
      return {
        id,
        reportId: payload.reportId,
        citizenId: fbUser.uid,
        citizenName: actor.name,
        rating,
        comment: clip(payload.comment, 1000),
        createdAt: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },
};

export default {
  authAPI,
  citizenAPI,
  categoryAPI,
  issueAPI,
  authorityAPI,
  adminAPI,
  userAPI,
  uploadAPI,
  notificationAPI,
  feedbackAPI,
};
