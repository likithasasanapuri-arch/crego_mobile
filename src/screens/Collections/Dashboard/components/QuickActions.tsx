import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { COLORS, RADIUS } from '../../../../constants/colors';
import type { CollectionsBottomTabParamList } from '../../CollectionsScreen';

const collectImg = require('../../../../assets/images/ChatGPT.png');
const giveImg = require('../../../../assets/images/chatgpt_give.png');

const QuickActions: React.FC = () => {
    const navigation = useNavigation<BottomTabNavigationProp<CollectionsBottomTabParamList>>();

    return (
        <View style={styles.wrap}>
            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Cheque Payments', { type: 'collect' })}
            >
                <View style={styles.info}>
                    <Image source={collectImg} style={styles.icon} resizeMode="contain" />
                    <View style={styles.textWrap}>
                        <Text style={styles.title}>Collect Cheque</Text>
                        <Text style={styles.subtitle}>Receive payment from a party via cheque.</Text>
                    </View>
                </View>
                <TouchableOpacity
                    style={styles.btn}
                    onPress={() => navigation.navigate('Cheque Payments', { type: 'collect' })}
                >
                    <Text style={styles.btnText}>Collect Cheque</Text>
                </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Cheque Payments', { type: 'give' })}
            >
                <View style={styles.info}>
                    <Image source={giveImg} style={styles.icon} resizeMode="contain" />
                    <View style={styles.textWrap}>
                        <Text style={styles.title}>Give Cheque</Text>
                        <Text style={styles.subtitle}>Make payment to a party via cheque.</Text>
                    </View>
                </View>
                <TouchableOpacity
                    style={styles.btn}
                    onPress={() => navigation.navigate('Cheque Payments', { type: 'give' })}
                >
                    <Text style={styles.btnText}>Give Cheque</Text>
                </TouchableOpacity>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    wrap: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    card: {
        flex: 1,
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.md,
        padding: 12,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        gap: 10,
    },
    info: { alignItems: 'center', gap: 8 },
    icon: { width: 64, height: 64 },
    textWrap: { alignItems: 'center' },
    title: { fontSize: 13, fontWeight: '700', color: COLORS.slate900, marginBottom: 2, textAlign: 'center' },
    subtitle: { fontSize: 11, color: COLORS.slate500, textAlign: 'center' },
    btn: {
        backgroundColor: COLORS.darkGreen,
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: 'center',
    },
    btnText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
});

export default QuickActions;
