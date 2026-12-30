export type Role = "CITIZEN" | "AUTHORITY" | "ADMIN";

export type IssueStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "REJECTED";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  serviceArea?: string;
  role: Role;
  isActive: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  active: boolean;
  createdAt?: string;
  issueCount?: number;
}

export interface StatusHistory {
  id: string;
  issueId?: string;
  previousStatus?: IssueStatus | null;
  oldStatus?: IssueStatus | null;
  newStatus: IssueStatus;
  note?: string;
  remarks?: string;
  changedBy: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  createdAt: string;
}

export interface Comment {
  id: string;
  issueId?: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  message: string;
  createdAt: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  categoryId?: string;
  latitude: number;
  longitude: number;
  address: string;
  imageUrl?: string | null;
  status: IssueStatus;
  priority: Priority;
  citizenId?: string;
  citizen?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    role: Role;
  };
  assignedAuthorityId?: string | null;
  assignedAuthority?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    role: Role;
    department?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  resolutionDescription?: string | null;
  resolutionRemarks?: string | null;
  resolutionImageUrl?: string | null;
  resolutionDate?: string | null;
  statusHistory?: StatusHistory[];
  comments?: Comment[];
}

export interface CitizenDashboardSummary {
  totalReports: number;
  submittedReports: number;
  pendingReports: number;
  inProgressReports: number;
  resolvedReports: number;
  rejectedReports: number;
  statusBreakdown: Record<IssueStatus, number>;
  recentReports: Issue[];
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  action: string;
  issueId?: string | null;
  issueTitle?: string | null;
  details: string;
  timestamp: string;
}

export interface AuthorityStats {
  totalIssues: number;
  totalAssigned: number;
  submitted: number;
  pendingReview: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  highPriority: number;
  criticalPriority: number;
  overdueHighPriority: number;
  categoryBreakdown: Record<string, number>;
  priorityBreakdown: Record<string, number>;
}

export interface AdminAnalytics {
  totalIssues: number;
  resolvedIssues: number;
  pendingIssues: number;
  inProgressIssues: number;
  rejectedIssues: number;
  avgResolutionTimeHours: number;
  avgResolutionTimeDays: string;
  reportsByCategory: { name: string; count: number; percentage: number }[];
  reportsByStatus: { status: string; count: number; color: string }[];
  reportsByPriority: { priority: string; count: number; color: string }[];
  monthlyTrend: { month: string; submitted: number; resolved: number }[];
  authoritiesPerformance: {
    id: string;
    name: string;
    email: string;
    assignedCount: number;
    inProgressCount: number;
    resolvedCount: number;
    active: boolean;
  }[];
}

export interface DashboardStats {
  totalIssues: number;
  submittedIssues: number;
  underReviewIssues: number;
  assignedIssues: number;
  inProgressIssues: number;
  resolvedIssues: number;
  rejectedIssues: number;
  highPriorityIssues: number;
  criticalIssues: number;
  totalCitizens: number;
  totalAuthorities: number;
  totalAdmins: number;
  issuesByCategory: Record<string, number>;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta;
  validationErrors?: Record<string, string>;
}

export interface NotificationItem {
  id: string;
  userId: string;
  reportId?: string | null;
  title: string;
  message: string;
  type: "STATUS_UPDATE" | "ASSIGNMENT" | "COMMENT" | "RESOLUTION" | "SYSTEM";
  isRead: boolean;
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  reportId: string;
  citizenId: string;
  citizenName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}
