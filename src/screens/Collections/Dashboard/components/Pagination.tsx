import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { COLORS } from '../../../../constants/colors';

interface PaginationProps {
    count: number;
    page: number;
    rowsPerPage: number;
    onPageChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ count, page, rowsPerPage, onPageChange }) => {
    const totalPages = Math.max(1, Math.ceil(count / rowsPerPage));
    const start = count === 0 ? 0 : page * rowsPerPage + 1;
    const end = Math.min(count, (page + 1) * rowsPerPage);
    const isFirstPage = page === 0;
    const isLastPage = page >= totalPages - 1;

    return (
        <View style={styles.row}>
            <Text style={styles.rangeText}>{start}–{end} of {count}</Text>
            <View style={styles.controls}>
                <TouchableOpacity
                    disabled={isFirstPage}
                    onPress={() => onPageChange(page - 1)}
                    style={[styles.btn, isFirstPage && styles.btnDisabled]}
                >
                    <ChevronLeft color={isFirstPage ? COLORS.slate300 : COLORS.slate700} size={20} />
                </TouchableOpacity>
                <TouchableOpacity
                    disabled={isLastPage}
                    onPress={() => onPageChange(page + 1)}
                    style={[styles.btn, isLastPage && styles.btnDisabled]}
                >
                    <ChevronRight color={isLastPage ? COLORS.slate300 : COLORS.slate700} size={20} />
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
    rangeText: { fontSize: 12, color: COLORS.slate500 },
    controls: { flexDirection: 'row', gap: 4 },
    btn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
    btnDisabled: { opacity: 0.5 },
});

export default Pagination;