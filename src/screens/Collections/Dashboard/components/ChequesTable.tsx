import React from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { formatCregoId } from '../utils/formatCregoId';
import {
    formatDateLabel,
    getDashboardActionMode,
    getDashboardCustomerName,
    getDashboardOrderStatus,
    getDashboardRowActionState,
    getShipmentProgressLabel,
} from '../dashboard-utils';
import { DashboardDrawerMode, DashboardOrder } from '../dashboard-types';
import { COLORS, RADIUS } from '../../../../constants/colors';

interface MiniTableActionsProps {
    actions: string[];
    actionState?: ReturnType<typeof getDashboardRowActionState>;
    item: DashboardOrder;
    onAction: (order: DashboardOrder, action: string, mode: DashboardDrawerMode) => void;
}

const knownActions = ['edit', 'accept', 'reject', 'preview', 'upload', 'pay', 'download_label', 'cancel', 'details'];

const getLabelForAction = (action: string, actionState?: ReturnType<typeof getDashboardRowActionState>): string => {
    if (action === 'pay') return 'Pay Again';
    if (action === 'download_label') return 'Download Label';
    if (action === 'upload') return actionState?.isReuploadRequired ? 'Re-upload' : 'Upload';
    if (action === 'accept' && actionState?.hasPendingRequestForMe) return 'Preview Request';
    if (action === 'edit') return 'Edit';
    if (action === 'cancel') return 'Cancel';
    if (action === 'details') return 'Details';
    return action.charAt(0).toUpperCase() + action.slice(1);
};

const getActionColors = (action: string) => {
    const isDanger = action === 'cancel' || action === 'reject';
    const isInfo = action === 'preview' || action === 'download_label' || action === 'details';
    const isEdit = action === 'edit';
    return {
        borderColor: isDanger ? COLORS.red : isInfo ? '#BFDBFE' : isEdit ? '#CBD5E1' : COLORS.green,
        color: isDanger ? COLORS.red : isInfo ? '#1E3A8A' : isEdit ? '#0F172A' : COLORS.green,
        backgroundColor: isDanger ? '#FEF2F2' : isInfo ? '#EFF6FF' : isEdit ? '#FFFFFF' : undefined,
    };
};

const MiniTableActions: React.FC<MiniTableActionsProps> = ({ actions, actionState, item, onAction }) => {
    const normalizedActions = actions.filter((action) => knownActions.includes(action));
    // Always ensure 'details' is present, just like OrdersTab does
    const withDetails = normalizedActions.includes('details') ? normalizedActions : [...normalizedActions, 'details'];
    const visibleActions = withDetails.length ? withDetails : ['details'];

    return (
        <View style={styles.actionsRow}>
            {visibleActions.map((action) => {
                const { borderColor, color, backgroundColor } = getActionColors(action);
                return (
                    <TouchableOpacity
                        key={action}
                        style={[styles.actionBtn, { borderColor, backgroundColor: backgroundColor || undefined }]}
                        onPress={() => onAction(item, action, getDashboardActionMode(action, actionState))}
                    >
                        <Text style={[styles.actionBtnText, { color }]}>{getLabelForAction(action, actionState)}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

function getStatusColor(status: string) {
    switch (String(status || '').toLowerCase().replace(/\s+/g, '_')) {
        case 'cancelled':
            return '#EF4444';
        case 'delivered':
            return '#7C3AED';
        case 'scheduled':
            return '#4F46E5';
        case 'picked_up':
            return '#8B5CF6';
        default:
            return '#1F2937';
    }
}

interface OrderRowCardProps {
    item: DashboardOrder;
    index: number;
    tab: 'receivables' | 'payables';
    accountId?: string | number;
    onAction: (order: DashboardOrder, action: string, mode: DashboardDrawerMode) => void;
}

const OrderRowCard: React.FC<OrderRowCardProps> = ({ item, index, tab, accountId, onAction }) => {
    const [isExpanded, setIsExpanded] = React.useState(false);
    const actionState = getDashboardRowActionState(item, tab, accountId);
    const orderLabel = item.orderNum || item.orderId?.replace(/-/g, '').substring(0, 15).toUpperCase() || '-';
    const statusText = getDashboardOrderStatus(item).stage;
    const statusColor = getStatusColor(statusText);

    return (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.9}
            onPress={() => setIsExpanded(!isExpanded)}
        >
            <View style={styles.rowTop}>
                <Text style={styles.slNo}>{String(index + 1).padStart(2, '0')}</Text>
                <View style={styles.payeeCol}>
                    <Text style={styles.payeeRoleLabel}>
                        {tab === 'payables' ? 'Receiver Name' : 'Payee Name'}
                    </Text>
                    <Text style={styles.payeeName}>{getDashboardCustomerName(item, tab)}</Text>
                    {item.cregoId && <Text style={styles.payeeCode}>{formatCregoId(item.cregoId)}</Text>}
                </View>
                <View style={styles.amountCol}>
                    <Text style={styles.totalAmount}>{item.totalAmount}</Text>
                    <Text style={styles.chequesCount}>
                        {item.numCheques} cheque{item.numCheques > 1 ? 's' : ''}
                    </Text>
                </View>
            </View>

            <View style={styles.rowGrid}>
                <View style={styles.gridItem}>
                    <Text style={styles.gridLabel}>Pick Up</Text>
                    <Text style={styles.gridValue}>{formatDateLabel(item.rawData?.pickup_date)}</Text>
                </View>
                <View style={styles.gridItem}>
                    <Text style={styles.gridLabel}>Deposit</Text>
                    <Text style={styles.gridValue}>{item.depositDate}</Text>
                </View>
                <View style={styles.gridItem}>
                    <Text style={styles.gridLabel}>Status</Text>
                    <Text style={[styles.gridValue, { color: statusColor, fontWeight: '800' }]}>
                        {statusText}
                    </Text>
                </View>
            </View>

            {isExpanded && (
                <>
                    <Text style={styles.shipmentProgress}>{getShipmentProgressLabel(item)}</Text>
                    <MiniTableActions actions={actionState.actions} actionState={actionState} item={item} onAction={onAction} />
                </>
            )}

            <View style={styles.footerRow}>
                <Text style={styles.orderNum}>Order #{orderLabel}</Text>
                <Text style={[styles.chevron, { color: isExpanded ? '#059669' : '#16a34a' }]}>
                    {isExpanded ? '▾' : '\u00BB'}
                </Text>
            </View>
        </TouchableOpacity>
    );
};

interface ChequesTableProps {
    orders: DashboardOrder[];
    tab: 'receivables' | 'payables';
    loading: boolean;
    accountId?: string | number;
    onAction: (order: DashboardOrder, action: string, mode: DashboardDrawerMode) => void;
    scrollEnabled?: boolean; // set false when nested inside another scroll view
}

const ChequesTable: React.FC<ChequesTableProps> = ({ orders, tab, loading, accountId, onAction, scrollEnabled = false }) => {
    if (!loading && orders.length === 0) {
        return (
            <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>No {tab} found.</Text>
            </View>
        );
    }

    return (
        <FlatList
            data={orders}
            scrollEnabled={scrollEnabled}
            keyExtractor={(item, i) => item.orderId || String(i)}
            renderItem={({ item, index }) => (
                <OrderRowCard item={item} index={index} tab={tab} accountId={accountId} onAction={onAction} />
            )}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        />
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowOffset: { width: 0, height: 1 },
        shadowRadius: 4,
        elevation: 1,
    },
    rowTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    slNo: { fontSize: 12, fontWeight: '700', color: '#9CA3AF', width: 20 },
    payeeCol: { flex: 1 },
    payeeRoleLabel: { fontSize: 9.5, color: '#9CA3AF', fontWeight: '700', textTransform: 'uppercase', marginBottom: 1 },
    payeeName: { fontSize: 14, fontWeight: '800', color: '#1F2937' },
    payeeCode: { fontSize: 11, color: '#6B7280', marginTop: 1 },
    amountCol: { alignItems: 'flex-end' },
    totalAmount: { fontSize: 15, fontWeight: '900', color: '#1F2937' },
    chequesCount: { fontSize: 10.5, color: '#9CA3AF', marginTop: 2 },
    rowGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        gap: 8,
    },
    gridItem: { flex: 1 },
    gridLabel: { fontSize: 10, color: '#9CA3AF', fontWeight: '600', marginBottom: 2 },
    gridValue: { fontSize: 12, color: '#1F2937', fontWeight: '700' },
    shipmentProgress: {
        fontSize: 12,
        color: '#374151',
        fontWeight: '600',
        marginTop: 10,
        backgroundColor: '#F9FAFB',
        padding: 8,
        borderRadius: 8,
    },
    actionsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 10 },
    actionBtn: { borderWidth: 1, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 12, alignItems: 'center', minWidth: 80, flexGrow: 1 },
    actionBtnText: { fontSize: 12, fontWeight: '700' },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        paddingTop: 8,
        marginTop: 10,
    },
    orderNum: { fontSize: 10.5, color: '#9CA3AF', fontWeight: '600' },
    chevron: { fontSize: 13, fontWeight: '800' },
    emptyWrap: { paddingVertical: 24, alignItems: 'center' },
    emptyText: { fontSize: 12, color: '#9CA3AF' },
});

export default ChequesTable;
export { MiniTableActions };