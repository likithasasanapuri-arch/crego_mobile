// ─ Dashboard Utility Functions ────────────────────────────────────────────

import { DashboardOrder, ChartDataPoint, OrderStatusCount, DashboardDrawerMode } from './dashboard-types';

export type { ChartDataPoint, OrderStatusCount };

export function formatCregoId(value?: string | null) {
    return String(value || '').replace(/^((?:CRG|IRG|[CI][A-Z]{2}))-/i, '$1').toUpperCase();
}

// ── Currency Formatting ──────────────────────────────────────────────────
export const formatCurrency = (value: number): string =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    })
        .format(value)
        .replace('₹', '₹ ');

export const formatCompactCurrency = (value: number): string => {
    const sign = value < 0 ? '-' : '';
    const absoluteValue = Math.abs(value);
    const formatUnit = (amount: number, suffix: string) => {
        const formattedAmount = new Intl.NumberFormat('en-IN', {
            maximumFractionDigits: amount >= 100 ? 0 : 1,
        }).format(amount);
        return `${sign}₹ ${formattedAmount}${suffix}`;
    };

    if (absoluteValue >= 1000000000000) return formatUnit(absoluteValue / 1000000000000, ' L Cr');
    if (absoluteValue >= 10000000) return formatUnit(absoluteValue / 10000000, ' Cr');
    if (absoluteValue >= 100000) return formatUnit(absoluteValue / 100000, ' L');
    if (absoluteValue >= 1000) return formatUnit(absoluteValue / 1000, 'k');
    return formatCurrency(value);
};

export const formatStatCurrency = (value: number): string => {
    const fullAmount = formatCurrency(value);
    return fullAmount.replace(/\s/g, '').length > 11 ? formatCompactCurrency(value) : fullAmount;
};

export const parseCurrency = (value: unknown): number => {
    if (typeof value === 'number') return value;
    const normalized = String(value || '').replace(/[^0-9.-]/g, '');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
};

export const formatWeekly = (val: number): string | null => {
    if (val === 0) return null;
    if (val >= 100000) return `+${(val / 100000).toFixed(0)}L`;
    if (val >= 1000) return `+${(val / 1000).toFixed(0)}k`;
    return `+${val}`;
};

// ── Date Handling ────────────────────────────────────────────────────────
export const safeParseDate = (value?: unknown): Date | null => {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value === 'number') {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    const str = String(value).trim();
    if (!str) return null;

    const yyyyMmDdMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (yyyyMmDdMatch) {
        const year = parseInt(yyyyMmDdMatch[1], 10);
        const month = parseInt(yyyyMmDdMatch[2], 10) - 1;
        const day = parseInt(yyyyMmDdMatch[3], 10);
        const d = new Date(year, month, day);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    const ddMmYyyyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (ddMmYyyyMatch) {
        const day = parseInt(ddMmYyyyMatch[1], 10);
        const month = parseInt(ddMmYyyyMatch[2], 10) - 1;
        const year = parseInt(ddMmYyyyMatch[3], 10);
        const d = new Date(year, month, day);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    const d = new Date(str);
    if (!Number.isNaN(d.getTime())) {
        return d;
    }
    return null;
};

export const startOfDay = (date: Date): Date => 
    new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const toIsoDate = (d: Date): string => 
    d.toISOString().slice(0, 10);

export const formatDateLabel = (value?: string | null): string => {
    if (!value) return 'Pending';
    const date = safeParseDate(value);
    if (!date) return 'Pending';

    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = String(date.getFullYear());
    return `${dd}-${mm}-${yyyy}`;
};

export const dateIsInRange = (date: Date, startDate: string, endDate: string): boolean => {
    const start = startDate ? safeParseDate(startDate) : null;
    const end = endDate ? safeParseDate(endDate) : null;
    const startTime = start ? startOfDay(start).getTime() : Number.NEGATIVE_INFINITY;
    const endTime = end
        ? new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999).getTime()
        : Number.POSITIVE_INFINITY;
    const time = startOfDay(date).getTime();
    return time >= startTime && time <= endTime;
};

// ── Stage Formatting ─────────────────────────────────────────────────────
export const formatStageLabel = (value?: string): string => {
    const normalized = String(value || '').trim().toLowerCase();

    if (!normalized) return '-';
    if (normalized === 'payment pending') return 'Payment Pending';
    if (normalized === 'cheque_upload') return 'Cheque Upload';
    if (normalized === 'request_created') return 'Awaiting Approval';

    return String(value || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

// ── Order Status ─────────────────────────────────────────────────────────
export const getDashboardOrderStatus = (order: DashboardOrder) => {
    const isPaymentPending =
        (order.actions || []).includes('pay') ||
        String(order.waitingOn || '').toLowerCase() === 'payment pending' ||
        String(order.chequeStage || '').toLowerCase() === 'payment pending';

    return {
        stage: isPaymentPending ? 'Payment Pending' : formatStageLabel(order.chequeStage),
        waiting: isPaymentPending ? 'Payment Pending' : formatStageLabel(order.waitingOn),
    };
};

export const getDashboardCustomerName = (order: DashboardOrder, tab: 'receivables' | 'payables'): string => {
    return String(order.customerName || '').trim();
};

export const getOrderDepositDates = (order: DashboardOrder): Date[] => {
    const itemDates = (order.rawData?.ChequeItems || [])
        .map((item) => safeParseDate(item?.deposit_date))
        .filter((date): date is Date => Boolean(date));

    if (itemDates.length > 0) {
        return itemDates;
    }

    const displayDates = String(order.depositDate || '')
        .split(',')
        .map((value) => safeParseDate(value.trim()))
        .filter((date): date is Date => Boolean(date));

    if (displayDates.length > 0) {
        return displayDates;
    }

    return [];
};

export const getOrderPrimaryDepositDate = (order: DashboardOrder): Date | null => {
    const dates = getOrderDepositDates(order);
    if (dates.length === 0) return null;
    return dates.reduce((earliest, date) => (date.getTime() < earliest.getTime() ? date : earliest));
};

// ── Shipment Progress ────────────────────────────────────────────────────
export const getShipmentProgressLabel = (order: DashboardOrder): string => {
    const rawStage = String(
        order.rawData?.lifecycle_stage
        || order.lifecycleStage
        || order.chequeStage
        || 'request_created'
    );
    const stage = rawStage === 'ready_to_ship' ? 'crego_review' : rawStage;
    const reviewStatus = String(order.rawData?.admin_review_status || '').toLowerCase();
    const hasUploadedChequeData = Array.isArray(order.rawData?.ChequeItems)
        && order.rawData.ChequeItems.some((item) => item?.front_image_url || item?.cheque_number || item?.chequeNumber);

    const isPaymentPending =
        (order.actions || []).includes('pay') ||
        String(order.waitingOn || '').toLowerCase() === 'payment pending' ||
        String(order.chequeStage || '').toLowerCase() === 'payment pending';

    if (isPaymentPending) return 'Payment Pending';
    if (stage === 'cancelled') return 'Cancelled';
    if (stage === 'cheque_upload' && reviewStatus === 'rejected') return 'Re-upload Required';
    if (stage === 'request_created' && hasUploadedChequeData) return 'Cheques Uploaded';

    switch (stage) {
        case 'request_created':
            return 'Request Created';
        case 'cheque_upload':
            return 'Cheques Uploaded';
        case 'crego_review':
            return 'Crego Confirmation';
        case 'picked_up':
            return 'Pickup Done';
        case 'in_transit':
            return 'In Transit';
        case 'at_hq':
        case 'depositing':
        case 'credited':
        case 'bounced':
            return 'Received at Crego HQ';
        default:
            return formatStageLabel(stage);
    }
};

export const isCreatorGiveOrder = (order?: DashboardOrder | null): boolean => (
    order?.rawData?.payment_type === 'give'
    && order.orderType === 'send'
);

export const canEditDashboardOrder = (order: DashboardOrder): boolean => (
    Boolean(order.rawData?.statusMeta?.canEdit)
    && String(order.rawData?.lifecycle_stage || order.lifecycleStage || '').toLowerCase() === 'request_created'
);

export const canShowDashboardDownloadLabel = (order: DashboardOrder): boolean => {
    const stage = String(order.rawData?.lifecycle_stage || order.lifecycleStage || order.chequeStage || '').toLowerCase();
    const postPickupStages = ['picked_up', 'in_transit', 'at_hq', 'depositing', 'credited', 'bounced', 'cancelled'];
    
    if (postPickupStages.includes(stage)) {
        return false;
    }

    const statusMeta = order.rawData?.statusMeta;
    const deliveryMetadata = order.rawData?.delivery_metadata;
    const remoteStatusId = String(
        statusMeta?.deliveryRemoteStatusId
        || deliveryMetadata?.last_remote_status_id
        || ''
    );
    const remoteStatus = String(
        statusMeta?.deliveryRemoteStatus
        || deliveryMetadata?.last_remote_status
        || order.chequeStage
        || ''
    ).toLowerCase();

    return Boolean(statusMeta?.labelUrl || deliveryMetadata?.label_url)
        || Boolean(statusMeta?.canDownloadLabel)
        || ['11', '38'].includes(remoteStatusId)
        || /out for pickup|pickup generated/.test(remoteStatus);
};

export const hasPendingDashboardDateChangeRequest = (
    order: DashboardOrder,
    accountId?: string | number
): boolean => {
    const history = order.rawData?.statusHistory || order.rawData?.StatusHistory || [];
    const getMetadata = (entry: Record<string, unknown>) => (
        entry.metadata && typeof entry.metadata === 'object'
            ? entry.metadata as Record<string, unknown>
            : {}
    );
    const latestDateChangeRequest = Array.isArray(history)
        ? [...history].reverse().find((entry) => getMetadata(entry).type === 'deposit_date_change_request')
        : null;

    if (!latestDateChangeRequest || getMetadata(latestDateChangeRequest).applied) {
        return false;
    }

    const isRequestFromMe = String(latestDateChangeRequest.actorAccountId || '') === String(accountId || '')
        || String(latestDateChangeRequest.actor_account_id || '') === String(accountId || '');

    return !isRequestFromMe || Boolean((order.actions || []).includes('accept'));
};

export interface DashboardActionState {
    actions: string[];
    hasPendingRequestForMe: boolean;
    isReuploadRequired: boolean;
}

export type DashboardRowActionState = DashboardActionState;

export const getDashboardRowActionState = (
    order: DashboardOrder,
    tab: 'receivables' | 'payables',
    accountId?: string | number
): DashboardActionState => {
    const hasPendingRequestForMe = hasPendingDashboardDateChangeRequest(order, accountId);
    const baseActions = (isCreatorGiveOrder(order) ? (order.actions || []).filter((action) => action !== 'upload') : (order.actions || []))
        .filter((action) => action !== 'edit' || canEditDashboardOrder(order))
        .filter((action) => action !== 'download_label' || (tab === 'payables' && canShowDashboardDownloadLabel(order)));

    let finalActions = [...baseActions];

    if (hasPendingRequestForMe) {
        if (finalActions.includes('accept') && !finalActions.includes('reject')) {
            finalActions.push('reject');
        }
        finalActions = finalActions.filter((action) => action !== 'preview');
    } else if (tab === 'payables') {
        finalActions = finalActions.filter((action) => action !== 'reject');
    }

    if (tab === 'receivables') {
        finalActions = finalActions.filter((action) => action !== 'preview' && action !== 'upload' && action !== 'reject');
    }

    if (finalActions.includes('edit') && !finalActions.includes('cancel')) {
        finalActions.push('cancel');
    }

    return {
        actions: [...new Set(finalActions)],
        hasPendingRequestForMe,
        isReuploadRequired: String(order.rawData?.admin_review_status || '').toLowerCase() === 'rejected'
    };
};

export const getDashboardActionMode = (
    action: string,
    actionState?: Pick<DashboardActionState, 'hasPendingRequestForMe' | 'isReuploadRequired'>
): DashboardDrawerMode => {
    if (action === 'pay') return 'pay';
    if (action === 'accept') return actionState?.hasPendingRequestForMe ? 'preview' : 'accept';
    if (action === 'reject') return 'reject';
    if (action === 'preview') return 'preview';
    if (action === 'edit') return 'edit';
    if (action === 'upload') return 'upload';
    if (action === 'cancel') return 'cancel';
    if (action === 'details') return actionState?.isReuploadRequired ? 'edit' : 'view';
    return 'view';
};

// ── CTM Score Status ─────────────────────────────────────────────────────
export const getScoreStatus = (score: number): string => {
    if (score >= 90) return 'Excellent';
    if (score >= 75) return 'Strong';
    if (score >= 60) return 'Moderate';
    if (score >= 40) return 'High Caution';
    if (score > 0) return 'High Risk';
    return 'No Activity';
};

// ── Order Filtering & Sorting ────────────────────────────────────────────
export const getDateFilteredOrder = (order: DashboardOrder, startDate: string, endDate: string): DashboardOrder | null => {
    if (!startDate && !endDate) return order;

    const matchingItems = (order.rawData?.ChequeItems || []).filter((item) => {
        const date = safeParseDate(item?.deposit_date);
        return date ? dateIsInRange(date, startDate, endDate) : false;
    });

    if (matchingItems.length > 0) {
        const dateLabels = [...new Set(
            matchingItems
                .map((item) => formatDateLabel(item.deposit_date))
                .filter((value) => value !== 'Pending')
        )];
        const amount = matchingItems.reduce((sum, item) => sum + parseCurrency(item.amount), 0);

        return {
            ...order,
            numCheques: matchingItems.length,
            totalAmount: amount > 0 ? formatCurrency(amount) : order.totalAmount,
            depositDate: dateLabels.length ? dateLabels.join(', ') : order.depositDate
        };
    }

    const displayDates = String(order.depositDate || '')
        .split(',')
        .map((value) => safeParseDate(value.trim()))
        .filter((date): date is Date => Boolean(date));

    return displayDates.some((date) => dateIsInRange(date, startDate, endDate)) ? order : null;
};

export const isActionable = (order: DashboardOrder): boolean => {
    const actions = order.actions || [];
    return actions.some(a => a !== 'details' && a !== 'preview');
};

export const sortDashboardOrders = (orders: DashboardOrder[]): DashboardOrder[] =>
    [...orders].sort((a, b) => {
        const aActionable = isActionable(a);
        const bActionable = isActionable(b);
        if (aActionable && !bActionable) return -1;
        if (!aActionable && bActionable) return 1;

        const dateA = safeParseDate(a.rawData?.pickup_date);
        const dateB = safeParseDate(b.rawData?.pickup_date);

        if (!dateA && !dateB) return 0;
        if (!dateA) return 1;
        if (!dateB) return -1;
        return dateA.getTime() - dateB.getTime();
    });

export const getOrderStatusCounts = (orders: DashboardOrder[]): OrderStatusCount => {
    let completed = 0;
    let cancelled = 0;
    let pendingPayment = 0;

    orders.forEach((order) => {
        const lifecycle = String(order.rawData?.lifecycle_stage || order.lifecycleStage || order.chequeStage || '').toLowerCase();
        const paymentStatus = String(order.rawData?.payment_status || '').toLowerCase();

        if (lifecycle === 'cancelled') {
            cancelled++;
        } else if (paymentStatus === 'completed') {
            completed++;
        } else {
            pendingPayment++;
        }
    });

    return { completed, cancelled, pendingPayment };
};

// ── Chart Data Generation ────────────────────────────────────────────────
export const getChartSeries = (orders: DashboardOrder[]): ChartDataPoint[] => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
        return {
            key: `${date.getFullYear()}-${String(date.getMonth()).padStart(2, '0')}`,
            label: date.toLocaleDateString('en-US', { month: 'long' })
        };
    });

    const totals = new Map(months.map((month) => [month.key, 0]));

    orders
        .filter((order) => {
            const lifecycle = String(order.rawData?.lifecycle_stage ?? order.lifecycleStage ?? order.chequeStage ?? '');
            return lifecycle.toLowerCase() === 'credited';
        })
        .forEach((order) => {
            const creditedAt = order.rawData?.updatedAt || order.rawData?.createdAt;
            if (!creditedAt) return;

            const d = new Date(creditedAt);
            if (Number.isNaN(d.getTime())) return;

            const monthKey = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
            if (!totals.has(monthKey)) return;

            totals.set(
                monthKey,
                (totals.get(monthKey) || 0) +
                    parseCurrency(order.rawData?.total_amount ?? order.totalAmount)
            );
        });

    const values = months.map((month) => totals.get(month.key) || 0);
    return months.map((month, index) => ({
        label: month.label,
        value: values[index]
    }));
};
