import React from 'react';
import { View, Text, ActivityIndicator, Modal, StyleSheet } from 'react-native';
import { COLORS } from '../../../../constants/colors';

interface LoadingOverlayProps {
    isVisible: boolean;
    title: string;
    subtitle: string;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ isVisible, title, subtitle }) => (
    <Modal visible={isVisible} transparent animationType="fade">
        <View style={styles.backdrop}>
            <View style={styles.card}>
                <ActivityIndicator size="large" color={COLORS.green} />
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
            </View>
        </View>
    </Modal>
);

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
    card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 24, alignItems: 'center', gap: 8, minWidth: 220 },
    title: { fontSize: 14, fontWeight: '700', color: COLORS.slate900 },
    subtitle: { fontSize: 12, color: COLORS.slate500, textAlign: 'center' },
});

export default LoadingOverlay;