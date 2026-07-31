import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { COLORS, RADIUS } from '../../../../constants/colors';

interface SearchToolbarProps {
    showClose?: boolean;
    onExpand?: () => void;
    onSearch?: (term: string) => void;
}

const SearchToolbar: React.FC<SearchToolbarProps> = ({ showClose, onExpand, onSearch }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const applySearch = () => onSearch?.(searchTerm);

    return (
        <View style={styles.row}>
            <View style={styles.searchBox}>
                <TextInput
                    value={searchTerm}
                    onChangeText={setSearchTerm}
                    onSubmitEditing={applySearch}
                    placeholder="Search by Customer Name or Crego ID"
                    placeholderTextColor={COLORS.slate400}
                    style={styles.input}
                />
                <Search size={18} color={COLORS.slate400} />
            </View>
            <TouchableOpacity style={styles.searchBtn} onPress={applySearch}>
                <Text style={styles.searchBtnText}>Search</Text>
            </TouchableOpacity>
            {showClose && onExpand && (
                <TouchableOpacity style={styles.closeBtn} onPress={onExpand}>
                    <X size={18} color={COLORS.slate500} />
                </TouchableOpacity>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    searchBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.slate200,
        borderRadius: RADIUS.sm,
        paddingHorizontal: 10,
        height: 36,
    },
    input: { flex: 1, fontSize: 12, color: COLORS.slate500 },
    searchBtn: {
        backgroundColor: COLORS.darkGreen,
        height: 36,
        borderRadius: RADIUS.sm,
        paddingHorizontal: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: RADIUS.sm,
        backgroundColor: COLORS.slate100,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default SearchToolbar;