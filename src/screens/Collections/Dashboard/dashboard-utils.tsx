// dashboard-utils.ts
// Formatting, mapping, and business-rule helpers for the mobile Dashboard.
// Ports the logic your web dashboard-utils.ts already encodes (stage labels,
// status colors, action-state per row) so both platforms behave the same way.
// NOTE: getDashboardRowActionState() below is a reasonable default based on
// the stage machine already in your app (request_created -> ... -> credited).
// Tune the `pendingForMe` checks once your real backend rule is confirmed.

import { ChecklistItem, DashboardOrder, DashboardTab } from "./dashboard-types";

// ── Currency & date formatting ────────────────────────────────────────────
export const formatCurrency = (amount: number): string => {
  if (!amount || Number.isNaN(amount)) return "₹0";
  return `₹${amount.toLocaleString("en-IN")}`;
};

// Compact form used on stat cards, e.g. 4.5L / 12.3K
export const formatStatCurrency = (amount: number): string => {
  if (!amount || Number.isNaN(amount)) return "₹0";
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
};

export const formatWeekly = (amount: number): string => {
  if (!amount) return "";
  return `+${formatStatCurrency(amount)}`;
};

export const parseCurrency = (value: string | number | undefined | null): number => {
  if (typeof value === "number") return value;
  if (!value) return 0;
  const cleaned = String(value).replace(/[^0-9.]/g, "");
  return Number(cleaned) || 0;
};

export const safeParseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDateLabel = (value?: string | null): string => {
  const date = safeParseDate(value);
  if (!date) return "Pending";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = String(date.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
};

export const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);

export const formatCregoId = (id?: string | number | null): string => {
  if (!id) return "—";
  const s = String(id);
  return s.length > 4 ? `${s.slice(0, 4)}-${s.slice(4)}` : s;
};

// ── Stage / status mapping ────────────────────────────────────────────────
const STAGE_LABELS: Record<string, string> = {
  request_created: "Awaiting Approval",
  cheque_upload: "Cheque Upload",
  crego_review: "Crego Review",
  ready_to_ship: "Ready to Ship",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  at_hq: "At Crego HQ",
  depositing: "Depositing",
  credited: "Credited",
  bounced: "Bounced",
  cancelled: "Cancelled",
};

export const formatStageLabel = (stage: string): string =>
  STAGE_LABELS[stage] || (stage ? stage.replace(/_/g, " ") : "Scheduled");

export const getStatusColor = (stage: string): string => {
  switch (stage) {
    case "credited":
    case "deposited":
      return "#10B981";
    case "bounced":
      return "#EF4444";
    case "cancelled":
      return "#9CA3AF";
    case "picked_up":
    case "in_transit":
    case "at_hq":
    case "depositing":
      return "#8B5CF6";
    default:
      return "#4F46E5";
  }
};

const SHIPMENT_STAGE_ORDER = [
  "ready_to_ship",
  "picked_up",
  "in_transit",
  "at_hq",
  "depositing",
  "credited",
];

export const getShipmentProgressLabel = (order: DashboardOrder): string => {
  const idx = SHIPMENT_STAGE_ORDER.indexOf(order.stage);
  if (idx === -1) return "Not started";
  if (order.stage === "credited") return "Completed";
  return `${formatStageLabel(order.stage)} (${idx + 1}/${SHIPMENT_STAGE_ORDER.length})`;
};

export const getDashboardCustomerName = (order: DashboardOrder): string => order.customerName || "Unknown Party";

// ── Order mapping (backend -> UI shape) ───────────────────────────────────
export const mapDashboardOrder = (o: any, accountId?: string | number): DashboardOrder => {
  // Support both pre-formatted backend responses and raw database fallbacks
  const isCollect = o.orderType === "receive" || o.orderType === "collect" || o.payment_type === "collect" || !o.payment_type;
  
  const stage = o.chequeStage || o.lifecycleStage || o.lifecycle_stage || o.status || "request_created";
  
  let payeeData: any = {};
  try {
    payeeData = typeof o.payee_data === "string" ? JSON.parse(o.payee_data) : o.payee_data || o.rawData?.payeeData || {};
  } catch {
    payeeData = {};
  }

  const customerName =
    o.customerName ||
    payeeData.businessName ||
    payeeData.contactName ||
    payeeData.ownerName ||
    o.party ||
    o.payee_name ||
    "Unknown Party";

  const amountValue = Number(
    o.rawData?.total_amount || 
    o.total_amount || 
    o.amount || 
    o.cheque_amount || 
    (typeof o.totalAmount === "number" ? o.totalAmount : parseCurrency(o.totalAmount)) || 
    0
  );

  const totalAmountStr = typeof o.totalAmount === "string" ? o.totalAmount : formatCurrency(amountValue);

  return {
    orderId: o.orderId ? String(o.orderId) : o.id ? String(o.id) : o.order_id || "",
    orderNum: o.orderNum || o.order_number || (o.id ? `CRG-${o.id}` : undefined),
    customerName,
    cregoId: o.cregoId || payeeData.cregoId || o.crego_id || "",
    numCheques: Number(o.numCheques ?? o.num_cheques ?? (Array.isArray(o.cheques) ? o.cheques.length : 1)),
    totalAmount: totalAmountStr,
    totalAmountValue: amountValue,
    depositDate: o.depositDate || formatDateLabel(o.deposit_date),
    chequeStage: o.chequeStageLabel || formatStageLabel(stage),
    stage,
    waitingOn: o.waitingOn || o.waiting_on,
    actions: Array.isArray(o.actions) ? o.actions : getDashboardRowActionState(
      { stage, orderType: isCollect ? "collect" : "give" } as DashboardOrder,
      isCollect ? "receivables" : "payables",
      accountId
    ).actions,
    orderType: isCollect ? "collect" : "give",
    accountId,
    rawData: o.rawData || o,
  };
};

// ── Row action-state logic ────────────────────────────────────────────────
export interface DashboardRowActionState {
  actions: string[];
  hasPendingRequestForMe: boolean;
  isReuploadRequired: boolean;
}

/**
 * Decides which action buttons a row should show.
 * Default rule set (tune to match your backend's real approval flow):
 *  - receivables tab = orders where you're collecting money
 *  - payables tab    = orders where you're paying out
 *  - request_created = waiting on approval from the other party
 *  - cheque_upload    = cheque images/details need uploading
 *  - bounced          = cheque bounced, can re-upload or cancel
 */
export const getDashboardRowActionState = (
  order: Pick<DashboardOrder, "stage"> & { orderType?: string },
  tab: DashboardTab,
  _accountId?: string | number
): DashboardRowActionState => {
  const stage = order.stage;
  const isReuploadRequired = stage === "bounced";
  let actions: string[] = [];
  let hasPendingRequestForMe = false;

  if (tab === "receivables") {
    switch (stage) {
      case "request_created":
        actions = ["edit", "cancel"];
        break;
      case "cheque_upload":
      case "bounced":
        actions = ["upload"];
        break;
      case "crego_review":
      case "ready_to_ship":
      case "picked_up":
      case "in_transit":
      case "at_hq":
      case "depositing":
        actions = ["preview", "details"];
        break;
      default:
        actions = ["details"];
    }
  } else {
    switch (stage) {
      case "request_created":
        actions = ["accept", "reject"];
        hasPendingRequestForMe = true;
        break;
      case "cheque_upload":
        actions = ["pay"];
        break;
      case "bounced":
        actions = ["pay"];
        break;
      case "crego_review":
      case "ready_to_ship":
      case "picked_up":
      case "in_transit":
      case "at_hq":
      case "depositing":
        actions = ["download_label", "details"];
        break;
      default:
        actions = ["details"];
    }
  }

  return { actions, hasPendingRequestForMe, isReuploadRequired };
};

export const getDashboardActionMode = (
  action: string,
  actionState?: DashboardRowActionState
) => {
  if (action === "accept" && actionState?.hasPendingRequestForMe) return "accept";
  return action;
};

export const canShowDashboardDownloadLabel = (order: DashboardOrder): boolean =>
  SHIPMENT_STAGE_ORDER.includes(order.stage) && order.stage !== "credited";

export const sortDashboardOrders = (orders: DashboardOrder[]): DashboardOrder[] =>
  [...orders].sort((a, b) => {
    const da = safeParseDate(a.rawData?.pickup_date)?.getTime() ?? 0;
    const db = safeParseDate(b.rawData?.pickup_date)?.getTime() ?? 0;
    return db - da;
  });

export const getDateFilteredOrder = (
  orders: DashboardOrder[],
  range: { startDate: string; endDate: string }
): DashboardOrder[] => {
  const start = safeParseDate(range.startDate)?.getTime() ?? -Infinity;
  const end = safeParseDate(range.endDate)?.getTime() ?? Infinity;
  return orders.filter((o) => {
    const t = safeParseDate(o.rawData?.pickup_date)?.getTime();
    if (t == null) return true;
    return t >= start && t <= end;
  });
};

export const getOrderPrimaryDepositDate = (order: DashboardOrder): string => order.depositDate;

// ── Aggregates for charts / stats / notifications ─────────────────────────
export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface OrderStatusCount {
  completed: number;
  pendingPayment: number;
  cancelled: number;
}

export const getOrderStatusCounts = (orders: DashboardOrder[]): OrderStatusCount => {
  let completed = 0;
  let pendingPayment = 0;
  let cancelled = 0;
  orders.forEach((o) => {
    if (o.stage === "credited") completed++;
    else if (o.stage === "cancelled") cancelled++;
    else pendingPayment++;
  });
  return { completed, pendingPayment, cancelled };
};

// Buckets order totals into the last 6 calendar months for the bar chart.
export const getChartSeries = (orders: DashboardOrder[]): ChartDataPoint[] => {
  const months: ChartDataPoint[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ label: d.toLocaleString("en-IN", { month: "short" }), value: 0 });
  }
  orders.forEach((o) => {
    const d = safeParseDate(o.rawData?.pickup_date || o.rawData?.created_at);
    if (!d) return;
    const monthsAgo =
      (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    const idx = 5 - monthsAgo;
    if (idx >= 0 && idx < 6) months[idx].value += o.totalAmountValue;
  });
  return months;
};

export const getScoreStatus = (score: number): string => {
  if (score >= 75) return "Excellent";
  if (score >= 50) return "Good";
  return "Needs Attention";
};

export const getScoreColor = (score: number): string => {
  if (score >= 75) return "#10B981";
  if (score >= 50) return "#F59E0B";
  return "#EF4444";
};

// Builds the profile completeness checklist shown on ChecklistCard.
export const buildProfileChecklist = (user: any, isBusiness: boolean): ChecklistItem[] => {
  const items: ChecklistItem[] = [
    { label: "Basic details added", complete: Boolean(user?.Name) },
    { label: "Phone number verified", complete: Boolean(user?.PhoneNumber) },
    { label: "Profile photo uploaded", complete: Boolean(user?.profile_image_url) },
  ];
  if (isBusiness) {
    items.push({ label: "GSTIN verified", complete: Boolean(user?.Gstin?.gstin_number) });
    items.push({ label: "Shop photo uploaded", complete: Boolean(user?.shop_image_url) });
  } else {
    items.push({ label: "Aadhaar verified", complete: Boolean(user?.Aadhaar?.adhaar_no) });
  }
  return items;
};

// Counts feeding the notification banner.
export const getNotificationCounts = (payables: DashboardOrder[], receivables: DashboardOrder[]) => {
  const acceptCount = payables.filter((o) => o.stage === "request_created").length;
  const uploadOrders = receivables.filter((o) => o.stage === "cheque_upload" || o.stage === "bounced");
  return {
    acceptCount,
    uploadOrdersCount: uploadOrders.length,
    uploadChequesCount: uploadOrders.reduce((sum, o) => sum + (o.numCheques || 1), 0),
  };
};