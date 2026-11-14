import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, Linking, StyleSheet, Alert } from 'react-native';
import { Camera, BadgeCheck, CircleUserRound, MapPin, ArrowUpRight } from 'lucide-react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { formatCregoId } from '../utils/formatCregoId';
import { COLORS, RADIUS } from '../../../../constants/colors';

interface GSTINData {
    trade_name?: string;
    bussiness_name?: string;
    gstin_number?: string;
    gst_adress?: string;
}
interface AadhaarData {
    adhaar_no?: string;
    address?: string;
    full_name?: string;
}

interface ProfileCardProps {
    loading: boolean;
    isBusiness: boolean;
    user: {
        Name?: string;
        Crego_Id?: string;
        profile_image_url?: string;
        shop_image_url?: string;
        Gstin?: GSTINData;
        Aadhaar?: AadhaarData;
        PhoneNumber?: string;
        email?: string;
    };
    // Called with the picked image's local URI (already selected via the native picker)
    onProfileImageUpload: (uri: string) => Promise<void>;
    onShopImageUpload: (uri: string) => Promise<void>;
    isUploading: boolean;
}

const ProfileCard: React.FC<ProfileCardProps> = ({
    loading,
    isBusiness,
    user,
    onProfileImageUpload,
    onShopImageUpload,
    isUploading,
}) => {
    const [addressExpanded, setAddressExpanded] = useState(false);

    const formatAddress = (addrString: string | undefined) => {
        if (!addrString) return 'Not Available';
        try {
            const parts = JSON.parse(addrString);
            return [parts.st, parts.loc, parts.dst, parts.stcd + '-' + parts.pncd].filter(Boolean).join(', ');
        } catch {
            return addrString
                .split(',')
                .map((p) => p.trim())
                .filter((p) => !/^\d+\.\d{4,}$/.test(p) && !/^n\/?a$/i.test(p))
                .join(', ');
        }
    };

    const gstin = user?.Gstin;
    const addressString = isBusiness ? gstin?.gst_adress : user?.Aadhaar?.address;
    const displayAddress = formatAddress(addressString);

    const profileImageSrc = user?.profile_image_url
        ? /^https?:\/\//i.test(user.profile_image_url)
            ? user.profile_image_url
            : `${process.env.EXPO_PUBLIC_UPLOADS_URL}${user.profile_image_url}`
        : undefined; // fall back to local default asset below

    const shopImageSrc = user?.shop_image_url
        ? /^https?:\/\//i.test(user.shop_image_url)
            ? user.shop_image_url
            : `${process.env.EXPO_PUBLIC_UPLOADS_URL}${user.shop_image_url}`
        : null;

    const pickImage = async (onPicked: (uri: string) => Promise<void>) => {
        const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
        if (result.didCancel || !result.assets || result.assets.length === 0) return;

        const uri = result.assets[0]?.uri;
        if (!uri) {
            Alert.alert('Image upload failed', 'Could not read the selected image.');
            return;
        }

        try {
            await onPicked(uri);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Failed to upload image.';
            Alert.alert('Image upload failed', message);
        }
    };

    return (
        <View style={styles.wrap}>
            {/* Business Card */}
            <View style={styles.businessCard}>
                <View style={styles.banner}>
                    {shopImageSrc && <Image source={{ uri: shopImageSrc }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
                    <TouchableOpacity
                        style={styles.bannerOverlay}
                        onPress={() => pickImage(onShopImageUpload)}
                        disabled={isUploading}
                    >
                        <Camera size={16} color={COLORS.white} />
                    </TouchableOpacity>
                </View>

                <View style={styles.profileInfo}>
                    <View style={styles.avatarWrap}>
                        <Image
                            source={profileImageSrc ? { uri: profileImageSrc } : require('../../../../assets/images/cregomainlogo.png')}
                            style={styles.avatar}
                        />
                        <TouchableOpacity
                            style={styles.avatarOverlay}
                            onPress={() => pickImage(onProfileImageUpload)}
                            disabled={isUploading}
                        >
                            <Camera size={14} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.businessDetails}>
                        <View style={styles.nameRow}>
                            <Text style={styles.businessName}>
                                {loading ? 'Loading...' : gstin?.trade_name || gstin?.bussiness_name || user?.Name || '—'}
                            </Text>
                            <BadgeCheck size={14} color={COLORS.info} style={{ marginTop: 2 }} />
                        </View>
                        <Text style={styles.gstInfo}>
                            {isBusiness
                                ? `GSTIN: ${loading ? '...' : gstin?.gstin_number || 'Not Applicable'}`
                                : `Aadhaar: ${loading ? '...' : user?.Aadhaar?.adhaar_no || 'Not Available'}`}
                        </Text>
                        <View style={styles.cregoBadge}>
                            <Text style={styles.cregoBadgeText}>
                                CREGO ID : {loading ? '...' : formatCregoId(user?.Crego_Id) || '—'}
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Info Side Panel */}
            <View style={styles.sidePanel}>
                <Text style={styles.sideHeader}>{isBusiness ? 'Business Information' : 'Personal Information'}</Text>

                {isBusiness ? (
                    <>
                        <InfoItem
                            label="Legal Name"
                            value={loading ? '...' : user?.Gstin?.bussiness_name || user?.Name || '—'}
                        />
                        <InfoItem label="Trade Name" value={loading ? '...' : user?.Gstin?.trade_name || '—'} />
                    </>
                ) : (
                    <InfoItem label="Owner Name" value={loading ? '...' : user?.Name || '—'} />
                )}

                <View style={styles.infoItem}>
                    <MapPin size={18} color={COLORS.slate500} style={styles.infoIcon} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.infoLabel}>{isBusiness ? 'Business Location' : 'Address'}</Text>
                        <Text style={styles.infoValue} numberOfLines={addressExpanded ? undefined : 3}>
                            {loading ? '...' : displayAddress}
                        </Text>
                        {!loading && displayAddress.length > 60 && (
                            <TouchableOpacity onPress={() => setAddressExpanded((v) => !v)}>
                                <Text style={styles.moreLess}>{addressExpanded ? 'less' : 'more'}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {isBusiness && (
                    <TouchableOpacity style={styles.nexusBtn} onPress={() => Linking.openURL('https://yourapp.com/nexus')}>
                        <Text style={styles.nexusText}>Nexus</Text>
                        <ArrowUpRight size={14} color={COLORS.green} />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};

const InfoItem = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.infoItem}>
        <CircleUserRound size={18} color={COLORS.slate500} style={styles.infoIcon} />
        <View style={{ flex: 1 }}>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value}</Text>
        </View>
    </View>
);

const styles = StyleSheet.create({
    wrap: { flexDirection: 'row', alignItems: 'stretch', gap: 12, marginBottom: 12 },
    businessCard: {
        flex: 1,
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        overflow: 'hidden',
    },
    banner: { height: 60, backgroundColor: COLORS.white },
    bannerOverlay: {
        position: 'absolute',
        bottom: 6,
        right: 6,
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileInfo: { alignItems: 'center', padding: 12, marginTop: -30 },
    avatarWrap: { width: 64, height: 64 },
    avatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: COLORS.white },
    avatarOverlay: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: COLORS.green,
        alignItems: 'center',
        justifyContent: 'center',
    },
    businessDetails: { alignItems: 'center', marginTop: 10, width: '100%' },
    // No numberOfLines on the Text below (see JSX) means long names wrap onto
    // multiple lines within the card's half-width instead of getting clipped
    // with "...". Cards stay side by side; they just grow taller as needed.
    nameRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, width: '100%', justifyContent: 'center', paddingHorizontal: 4 },
    businessName: { fontSize: 13, fontWeight: '700', color: COLORS.slate900, textAlign: 'center', flexShrink: 1 },
    gstInfo: { fontSize: 10, color: COLORS.slate500, marginTop: 3, textAlign: 'center', paddingHorizontal: 4 },
    cregoBadge: {
        marginTop: 6,
        backgroundColor: COLORS.successBg,
        borderRadius: 6,
        paddingVertical: 3,
        paddingHorizontal: 8,
        maxWidth: '100%',
    },
    cregoBadgeText: { fontSize: 10, fontWeight: '600', color: COLORS.green, flexShrink: 1, textAlign: 'center' },
    sidePanel: {
        flex: 1,
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        padding: 12,
        gap: 10,
    },
    sideHeader: { fontSize: 12, fontWeight: '700', color: COLORS.slate900, marginBottom: 2 },
    infoItem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
    infoIcon: { marginTop: 2 },
    infoLabel: { fontSize: 10, color: COLORS.slate500 },
    infoValue: { fontSize: 11, color: COLORS.slate900, marginTop: 1 },
    moreLess: { fontSize: 11, color: '#2563eb', marginTop: 2 },
    nexusBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: COLORS.green,
        borderRadius: 8,
        paddingVertical: 7,
        marginTop: 2,
    },
    nexusText: { fontSize: 11, fontWeight: '600', color: COLORS.green },
});

export default ProfileCard;