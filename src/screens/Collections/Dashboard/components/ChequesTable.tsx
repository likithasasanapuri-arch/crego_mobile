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

const knownActions = ['edit', 'accept', 'reject', 'preview', 'upload', 'pay', 'download_label', 'cancel'];

const getLabelForAction = (action: string, actionState?: ReturnType<typeof getDashboardRowActionState>): string => {
    if (action === 'pay') return 'Pay Again';
    if (action === 'download_label') return 'Download Label';
    if (action === 'upload') return actionState?.isReuploadRequired ? 'Re-upload' : 'Upload';
    if (action === 'accept' && actionState?.hasPendingRequestForMe) return 'Preview Request';
    if (action === 'details') return 'Details';
    return action.charAt(0).toUpperCase() + action.slice(1);
};

const getActionColors = (action: string) => {
    const isDanger = action === 'cancel' || action === 'reject';
    const isInfo = action === 'preview' || action === 'download_label';
    return {
        borderColor: isDanger ? COLORS.red : isInfo ? COLORS.infoBorder : COLORS.green,
        color: isDanger ? COLORS.red : isInfo ? COLORS.info : COLORS.green,
    };
};

const MiniTableActions: React.FC<MiniTableActionsProps> = ({ actions, actionState, item, onAction }) => {
    const normalizedActions = actions.filter((action) => knownActions.includes(action));
    const visibleActions = normalizedActions.length ? normalizedActions : ['details'];

    return (
        <View style={styles.actionsRow}>
            {visibleActions.map((action) => {
                const { borderColor, color } = getActionColors(action);
                return (
                    <TouchableOpacity
                        key={action}
                        style={[styles.actionBtn, { borderColor }]}
                        onPress={() => onAction(item, action, getDashboardActionMode(action, actionState))}
                    >
                        <Text style={[styles.actionBtnText, { color }]}>{getLabelForAction(action, actionState)}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

interface OrderRowCardProps {
    item: DashboardOrder;
    index: number;
    tab: 'receivables' | 'payables';
    accountId?: string | number;
    onAction: (order: DashboardOrder, action: string, mode: DashboardDrawerMode) => void;
}

const OrderRowCard: React.FC<OrderRowCardProps> = ({ item, index, tab, accountId, onAction }) => {
    const actionState = getDashboardRowActionState(item, tab, accountId);
    const orderLabel = item.orderNum || item.orderId?.replace(/-/g, '').substring(0, 15).toUpperCase() || '-';

    return (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.8}
            onPress={() => onAction(item, 'details', getDashboardActionMode('details', actionState))}
        >
            <View style={styles.cardTopRow}>
                <Text style={styles.slNo}>{String(index + 1).padStart(2, '0')}</Text>
                <View style={{ flex: 1 }}>
                    <Text style={styles.customerName} numberOfLines={1}>
                        {getDashboardCustomerName(item, tab)}
                    </Text>
                    {item.cregoId && <Text style={styles.cregoId}>{formatCregoId(item.cregoId)}</Text>}
                </View>
                <Text style={styles.amount}>{item.totalAmount}</Text>
            </View>

            <View style={styles.metaRow}>
                <MetaCell label={tab === 'receivables' ? 'Cheques' : 'Cheques'} value={String(item.numCheques).padStart(2, '0')} />
                <MetaCell label="Pick Up" value={formatDateLabel(item.rawData?.pickup_date)} />
                <MetaCell label="Deposit" value={item.depositDate} />
                <MetaCell label="Status" value={getDashboardOrderStatus(item).stage} />
            </View>

            <Text style={styles.shipmentProgress}>{getShipmentProgressLabel(item)}</Text>

            <MiniTableActions actions={actionState.actions} actionState={actionState} item={item} onAction={onAction} />

            <View style={styles.footerRow}>
                <Text style={styles.orderNum}>Order #{orderLabel}</Text>
                <Text style={styles.chevron}>{'\u00BB'}</Text>
            </View>
        </TouchableOpacity>
    );
};

const MetaCell = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.metaCell}>
        <Text style={styles.metaLabel}>{label}</Text>
        <Text style={styles.metaValue}>{value}</Text>
    </View>
);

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
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.sm,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        padding: 12,
        gap: 8,
    },
    cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    slNo: { fontSize: 11, color: COLORS.slate400, width: 20 },
    customerName: { fontSize: 13, fontWeight: '600', color: COLORS.slate900 },
    cregoId: { fontSize: 10, color: COLORS.slate500, marginTop: 1 },
    amount: { fontSize: 13, fontWeight: '700', color: COLORS.slate900 },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    metaCell: { minWidth: 70 },
    metaLabel: { fontSize: 10, color: COLORS.slate400 },
    metaValue: { fontSize: 11, color: COLORS.slate700, marginTop: 1 },
    shipmentProgress: { fontSize: 11, color: COLORS.slate500 },
    actionsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    actionBtn: { borderWidth: 1, borderRadius: 6, paddingVertical: 5, paddingHorizontal: 10 },
    actionBtnText: { fontSize: 11, fontWeight: '600' },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: COLORS.slate200,
        paddingTop: 6,
        marginTop: 2,
    },
    orderNum: { fontSize: 11, color: COLORS.slate700 },
    chevron: { fontSize: 14, fontWeight: '700', color: COLORS.green },
    emptyWrap: { paddingVertical: 24, alignItems: 'center' },
    emptyText: { fontSize: 12, color: COLORS.slate500 },
});

export default ChequesTable;
export { MiniTableActions };