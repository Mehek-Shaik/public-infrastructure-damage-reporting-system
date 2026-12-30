import { IssueStatus, Priority } from "../types";

export const ISSUE_CATEGORIES = [
  {
    name: "Pothole",
    description: "Asphalt cavities, surface craters, and wheel-damaging road depressions.",
  },
  {
    name: "Broken Streetlight",
    description: "Outages, flickering lamps, damaged poles, or dark crosswalk lighting.",
  },
  {
    name: "Water Leak",
    description: "Burst mains, continuous street seepage, leaking hydrants, or valve faults.",
  },
  {
    name: "Damaged Footpath",
    description: "Cracked sidewalks, uplifted pavers, missing curb ramps, or trip hazards.",
  },
  {
    name: "Open Drain",
    description: "Uncovered storm drains, broken grates, or blocked roadside drainage channels.",
  },
  {
    name: "Road Damage",
    description: "Collapsed pavement shoulders, severe cracking, sinking asphalt, or washouts.",
  },
  {
    name: "Garbage/Waste Issue",
    description: "Illegal dumping, overflowing public bins, or hazardous debris in public spaces.",
  },
  {
    name: "Traffic Signal Damage",
    description: "Malfunctioning signals, downed signs, or damaged intersection controllers.",
  },
  {
    name: "Other",
    description: "Other public infrastructure defects not covered by standard categories.",
  },
] as const;

export const STATUS_FLOW: IssueStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "ASSIGNED",
  "IN_PROGRESS",
  "RESOLVED",
];

export const ALLOWED_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  SUBMITTED: ["UNDER_REVIEW", "ASSIGNED"],
  UNDER_REVIEW: ["ASSIGNED", "REJECTED"],
  ASSIGNED: ["IN_PROGRESS", "REJECTED"],
  IN_PROGRESS: ["RESOLVED"],
  RESOLVED: [],
  REJECTED: [],
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
