import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, ArrowUp } from 'lucide-react-native';
import {
    formatCurrency,
    formatStatCurrency,
    formatWeekly,
} from '../dashboard-utils';
import { COLORS, RADIUS } from '../../../../constants/colors';

interface StatsCardsProps {
    totalReceivables: number;
    totalPayables: number;
    weeklyReceivables: number;
    weeklyPayables: number;
    receivablesOrdersCount: number;
    payablesOrdersCount: number;
}

const receiveIcon = require('../../../../assets/images/money-recive-svgrepo-com 1.png');
const sendIcon = require('../../../../assets/images/money-send-svgrepo-com 1.png');

const getStatFontSize = (value: number) => {
    const len = formatStatCurrency(value).replace(/\s/g, '').length;
    if (len >= 13) return 15;
    if (len >= 10) return 18;
    return 22;
};

const StatsCards: React.FC<StatsCardsProps> = ({
    totalReceivables,
    totalPayables,
    weeklyReceivables,
    weeklyPayables,
    receivablesOrdersCount,
    payablesOrdersCount,
}) => {
    return (
        <View style={styles.row}>
            {/* Receivables */}
            <View style={styles.card}>
                <View style={styles.labelRow}>
                    <View style={styles.labelLeft}>
                        <Image source={receiveIcon} style={styles.icon} />
                        <Text style={styles.heading}>Total Receivables</Text>
                    </View>
                    <ArrowDownLeft size={18} color={COLORS.green} />
                </View>
                <Text
                    style={[styles.value, { fontSize: getStatFontSize(totalReceivables) }]}
                    numberOfLines={1}
                >
                    {formatStatCurrency(totalReceivables)}
                </Text>
                <View style={styles.trendRow}>
                    <ArrowUp size={12} color={COLORS.green} />
                    <Text style={styles.trendText}>
                        {formatWeekly(weeklyReceivables)
                            ? `${formatWeekly(weeklyReceivables)} this week`
                            : `${receivablesOrdersCount} active orders`}
                    </Text>
                </View>
            </View>

            {/* Payables */}
            <View style={styles.card}>
                <View style={styles.labelRow}>
                    <View style={styles.labelLeft}>
                        <Image source={sendIcon} style={styles.icon} />
                        <Text style={styles.heading}>Total Payables</Text>
                    </View>
                    <ArrowUpRight size={18} color={COLORS.red} />
                </View>
                <Text
                    style={[styles.value, { fontSize: getStatFontSize(totalPayables) }]}
                    numberOfLines={1}
                >
                    {formatStatCurrency(totalPayables)}
                </Text>
                <View style={styles.trendRow}>
                    <ArrowUp size={12} color={COLORS.red} />
                    <Text style={[styles.trendText, { color: COLORS.red }]}>
                        {formatWeekly(weeklyPayables)
                            ? `${formatWeekly(weeklyPayables)} this week`
                            : `${payablesOrdersCount} active orders`}
                    </Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    card: {
        flex: 1,
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        padding: 12,
    },
    labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    labelLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
    icon: { width: 18, height: 18 },
    heading: { fontSize: 11, color: COLORS.slate500, flexShrink: 1 },
    value: { fontWeight: '800', color: COLORS.slate900, marginBottom: 6 },
    trendRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    trendText: { fontSize: 11, color: COLORS.green },
});

export default StatsCards;
