// dashboard-types.ts
// Shared types for the mobile Dashboard, mirroring the web app's dashboard-types.ts
// so the same backend payloads can be mapped the same way on both platforms.

export type DashboardTab = "receivables" | "payables";

export type DashboardDrawerMode =
  | "view"
  | "edit"
  | "accept"
  | "reject"
  | "preview"
  | "upload"
  | "pay"
  | "cancel"
  | "details";

export interface DashboardOrder {
  orderId: string;
  orderNum?: string;
  customerName: string;
  cregoId?: string;
  numCheques: number;
  totalAmount: string; // formatted, e.g. "₹45,000"
  totalAmountValue: number; // raw numeric value, used for chart/stat math
  depositDate: string; // formatted label, e.g. "18-07-2026" or "Pending"
  chequeStage: string; // human label, e.g. "Awaiting Approval"
  stage: string; // raw backend stage key, e.g. "request_created"
  waitingOn?: string; // who the order is currently waiting on
  actions: string[]; // action keys this row supports, e.g. ["accept","reject"]
  orderType: "collect" | "give";
  accountId?: string | number;
  rawData: any; // original backend order payload
}

export interface ChecklistItem {
  label: string;
  complete: boolean;
}

export interface ShopAccount {
  id: string | number;
  name: string;
  cregoId?: string;
  isBusiness?: boolean;
  ctmScore?: number;
  walletBalance?: number;
}

export interface NotificationCounts {
  acceptCount: number;
  uploadOrdersCount: number;
  uploadChequesCount: number;
}

export const DASHBOARD_COLORS = {
  green: "#16a34a",
  darkGreen: "#166534",
  red: "#ef4444",
  orange: "#f97316",
  blue: "#3b82f6",
  amber: "#f59e0b",
  slate: "#64748b",
};

// Action keys recognized by the action-button row. Anything else is dropped
// so an unexpected backend value never renders a broken/blank button.
export const KNOWN_DASHBOARD_ACTIONS = [
  "edit",
  "accept",
  "reject",
  "preview",
  "upload",
  "pay",
  "download_label",
  "cancel",
  "details",
] as const;

export type DashboardActionKey = (typeof KNOWN_DASHBOARD_ACTIONS)[number];