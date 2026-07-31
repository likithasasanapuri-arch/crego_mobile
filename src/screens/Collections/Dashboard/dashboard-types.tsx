// ─ Shared Types for Dashboard Components ──────────────────────────────────

export type DashboardDrawerMode = 'view' | 'pay' | 'accept' | 'reject' | 'preview' | 'edit' | 'upload' | 'cancel';

export type OrderType = 'receive' | 'send';

export type DashboardTab = 'receivables' | 'payables';

export type FulfillmentStatus = 'fulfilled' | 'partial' | null;

export interface ChequeItem {
    amount?: number | string | null;
    deposit_date?: string | null;
    front_image_url?: string | null;
    cheque_number?: string | null;
    chequeNumber?: string | null;
}

export interface PayeeData {
    cregoId?: string;
    businessName?: string;
    contactName?: string;
    ownerName?: string;
}

export interface OrderRawData {
    createdAt?: string;
    total_amount?: number | string;
    total_payable?: number | string;
    num_cheques?: number;
    pickup_date?: string;
    lifecycle_stage?: string;
    payment_status?: string;
    admin_review_status?: string;
    updatedAt?: string;
    statusMeta?: {
        canEdit?: boolean;
        canUpload?: boolean;
        canDownloadLabel?: boolean;
        shipmentId?: string | number;
        deliveryReference?: string | number | null;
        labelUrl?: string | null;
        deliveryDisplayStatus?: string | null;
        deliveryRemoteStatus?: string | null;
        deliveryRemoteStatusId?: string | number | null;
        [key: string]: unknown;
    };
    delivery_metadata?: {
        shiprocket_shipment_id?: string | number;
        shipment_id?: string | number;
        velocity_shipment_id?: string | number;
        velocity_order_id?: string | number;
        velocity_requested_order_id?: string | number;
        awb_code?: string | number;
        label_url?: string;
        last_remote_status?: string;
        last_remote_status_id?: string | number;
    };
    ChequeItems?: ChequeItem[];
    payeeData?: PayeeData;
    StatusHistory?: Array<Record<string, unknown>>;
    statusHistory?: Array<Record<string, unknown>>;
    [key: string]: unknown;
}

export interface DashboardOrder {
    slNo?: string;
    customerName: string;
    orderType?: OrderType;
    numCheques: number;
    totalAmount: string;
    depositDate: string;
    chequeStage: string;
    waitingOn: string;
    actions?: string[];
    orderId?: string;
    orderNum?: string;
    cregoId?: string;
    lifecycleStage?: string;
    fulfillmentStatus?: FulfillmentStatus;
    rawData?: OrderRawData;
}

export interface ChecklistItem {
    label: string;
    complete: boolean;
}

export interface ShopAccount {
    id?: string | number;
    name: string;
    cregoId?: string;
    ctmScore?: number;
}

export interface OrderStatusCount {
    completed: number;
    cancelled: number;
    pendingPayment: number;
}

export interface ChartDataPoint {
    label: string;
    value: number;
}

// ─ Dashboard color constants ──────────────────────────────────────────────
export const DASHBOARD_TABLE_COLORS = {
    darkGreen: '#166534',
    green: '#16a34a',
    sectionHeaderBg: '#eef8f2',
    sectionHeaderText: '#2f8f5b',
    lightGreen: '#f0fdf4',
    borderGreen: '#86efac',
    hoverGreen: '#dcfce7',
    danger: '#ef4444',
    dangerLight: '#fee2e2'
} as const;

// ─ MUI Table styling ──────────────────────────────────────────────────────
export const dashboardTableHeadSx = {
    bgcolor: DASHBOARD_TABLE_COLORS.lightGreen,
    '& .MuiTableCell-root': {
        bgcolor: DASHBOARD_TABLE_COLORS.lightGreen
    }
};

export const dashboardTableHeadCellSx = {
    fontWeight: 700,
    fontSize: '12px',
    bgcolor: DASHBOARD_TABLE_COLORS.lightGreen
};

export const dashboardMiniHeadCellSx = {
    fontWeight: 700,
    fontSize: '11px'
};
