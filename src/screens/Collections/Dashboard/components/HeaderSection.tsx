import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../../../constants/colors';

interface HeaderSectionProps {
    accountsCount: number;
    onMultiShopClick: () => void;
}

const HeaderSection: React.FC<HeaderSectionProps> = ({ accountsCount, onMultiShopClick }) => {
    if (accountsCount <= 1) return null;

    return (
        <View style={styles.row}>
            <TouchableOpacity style={styles.button} onPress={onMultiShopClick} activeOpacity={0.7}>
                <Text style={styles.buttonText}>View All {accountsCount} FIRMS</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: 16,
    },
    button: {
        borderWidth: 1,
        borderColor: COLORS.green,
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 14,
    },
    buttonText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.green,
    },
});

export default HeaderSection;