import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Info } from 'lucide-react-native';
import CregoMeter from './CregoMeter';
import { getScoreStatus } from '../dashboard-utils'; // pure logic, reused as-is
import { COLORS, RADIUS } from '../../../../constants/colors';

interface CTMCardProps {
    score: number;
    combinedOrdersLength: number;
}

const CTMCard: React.FC<CTMCardProps> = ({ score, combinedOrdersLength }) => {
    const ctmStatus = getScoreStatus(score);

    return (
        <View style={styles.card}>
            <View style={styles.titleRow}>
                <Text style={styles.title}>Crego Transaction Meter (CTM)</Text>
                <Info size={16} color={COLORS.slate500} />
            </View>

            <View style={styles.meterContainer}>
                <CregoMeter score={score} />
                <View style={styles.meterScore}>
                    <Text style={styles.yourScoreLabel}>Your Score</Text>
                    <Text style={styles.scoreValue}>{score}</Text>
                    <Text style={styles.scoreLabel}>of 100</Text>
                </View>
            </View>

            <Text style={styles.status}>{ctmStatus}</Text>

            <Text style={styles.basedOn}>
                Your CTM is Based on{' '}
                <Text style={{ color: COLORS.green }}>
                    {combinedOrdersLength
                        ? `Last ${String(Math.min(combinedOrdersLength, 5)).padStart(2, '0')} Transactions`
                        : 'No Transactions Yet'}
                </Text>
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        padding: 16,
        alignItems: 'center',
        marginBottom: 12,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 8 },
    title: { fontSize: 14, fontWeight: '700', color: COLORS.slate900 },
    meterContainer: { alignItems: 'center' },
    meterScore: { alignItems: 'center', marginTop: -8 },
    yourScoreLabel: { fontSize: 11, color: COLORS.slate500 },
    scoreValue: { fontSize: 28, fontWeight: '800', color: COLORS.slate900 },
    scoreLabel: { fontSize: 11, color: COLORS.slate500 },
    status: { marginTop: 8, fontSize: 13, fontWeight: '600', color: COLORS.slate700, textAlign: 'center' },
    basedOn: { marginTop: 6, fontSize: 12, color: COLORS.slate500, textAlign: 'center' },
});

export default CTMCard;