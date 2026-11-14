import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    Modal,
    StyleSheet,
    DeviceEventEmitter,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { axiosClient, getApiUrl, getAuthToken, setActiveAccount } from '../../../api/axios';
import LoadingOverlay from './components/LoadingOverlay';

// Sub-components
import HeaderSection from './components/HeaderSection';
import ProfileCard from './components/ProfileCard';
import QuickActions from './components/QuickActions';
import CTMCard from './components/CTMCard';
import ChecklistCard from './components/ChecklistCard';
import StatsCards from './components/StatsCards';
import ChequesTable from './components/ChequesTable';
import BarChart from './components/BarChart';
import NotificationBanner from './components/NotificationBanner';
import SearchToolbar from './components/SearchToolbar';
import Pagination from './components/Pagination';
import OrderDetailsModal from '../orders/OrderDetailsModal';
import EditOrderModal from '../orders/EditOrderModal';
// import MultiShopDashboard from './MultiShopDashboard'; // TODO: port separately

import { ChecklistItem, DashboardDrawerMode, DashboardOrder } from './dashboard-types';
import {
    canShowDashboardDownloadLabel,
    getDashboardActionMode,
    getChartSeries,
    getDashboardRowActionState,
    getDateFilteredOrder,
    getOrderPrimaryDepositDate,
    getOrderStatusCounts,
    parseCurrency,
    safeParseDate,
    sortDashboardOrders,
    toIsoDate,
    hasPendingDashboardDateChangeRequest,
} from './dashboard-utils';
import { COLORS, RADIUS } from '../../../constants/colors';

const API_URL = getApiUrl();

const DashboardScreen = () => {
    const [profile, setProfile] = useState<any>(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileRefreshKey, setProfileRefreshKey] = useState(0);
    const [token, setToken] = useState<string | null>(null);
    const selectedIndex = 0;
    const loading = profileLoading;
    const accounts = profile?.accounts || [];
    const currentAccount = accounts[selectedIndex] || {};
    const user: any = currentAccount?.user || profile?.user;
    const navigation = useNavigation<any>();
    const accountId = currentAccount?.id || user?.account_id || '';

    const [receivables, setReceivables] = useState<DashboardOrder[]>([]);
    const [payables, setPayables] = useState<DashboardOrder[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [filterLoading, setFilterLoading] = useState(false);
    const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerOrder, setDrawerOrder] = useState<DashboardOrder | null>(null);
    const [drawerMode, setDrawerMode] = useState<DashboardDrawerMode>('view');
    const [multiShopView, setMultiShopView] = useState(false);

    // Separate state slots for the two modal types — always mounted, toggled via these
    const [viewOrder, setViewOrder] = useState<DashboardOrder | null>(null);
    const [editOrder, setEditOrder] = useState<DashboardOrder | null>(null);
    const [dateRange] = useState({
        startDate: toIsoDate(new Date(Date.now() - 7 * 86400000)),
        endDate: toIsoDate(new Date(Date.now() + 180 * 86400000)),
    });
    const [isExpanded, setIsExpanded] = useState(false);
    const [expandedTab, setExpandedTab] = useState<'receivables' | 'payables'>('receivables');
    const [modalPage, setModalPage] = useState(0);
    const [modalRowsPerPage] = useState(5);
    const [bannerExpanded, setBannerExpanded] = useState(false);

    const refetch = useCallback(async () => {
        setProfileRefreshKey((value) => value + 1);
    }, []);

    useEffect(() => {
        let active = true;

        const loadProfile = async () => {
            setProfileLoading(true);
            try {
                const storedToken = await getAuthToken();
                if (!active) return;
                setToken(storedToken);

                if (!storedToken) {
                    setProfile(null);
                    return;
                }

                const response = await axiosClient.get('/auth/profile');
                const data = response.data || null;
                if (!active) return;

                setProfile(data);
                const firstAccount = data?.accounts?.[0];
                if (firstAccount) {
                    await setActiveAccount(
                        String(firstAccount.id || firstAccount.user?.account_id || ''),
                        String(firstAccount.user?.Crego_Id || '')
                    );
                }
            } catch (error) {
                console.error('Dashboard profile fetch failed:', error);
                if (active) setProfile(null);
            } finally {
                if (active) setProfileLoading(false);
            }
        };

        loadProfile();
        return () => {
            active = false;
        };
    }, [profileRefreshKey]);

    // Image upload handlers — now take a local file URI from expo-image-picker
    const handleProfileImageUpload = async (uri: string) => {
        if (!token || !user?.account_id) return;
        setIsUploading(true);
        try {
            const payload = new FormData();
            payload.append('profile_image', {
                uri,
                name: 'profile.jpg',
                type: 'image/jpeg',
            } as any);

            const response = await axiosClient.put(`/auth/profile/${user.account_id}`, payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const data = response.data;
            if (!response.status || (data && data.success === false)) {
                throw new Error((data && data.message) || 'Failed to upload profile image');
            }
            if (refetch) await refetch();
        } catch (error: any) {
            alert(error.message || 'Failed to upload profile image');
        } finally {
            setIsUploading(false);
        }
    };

    const handleShopImageUpload = async (uri: string) => {
        if (!token || !user?.account_id) return;
        setIsUploading(true);
        try {
            const payload = new FormData();
            payload.append('shop_image', {
                uri,
                name: 'shop.jpg',
                type: 'image/jpeg',
            } as any);

            const response = await axiosClient.put(`/auth/profile/${user.account_id}`, payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const data = response.data;
            if (!response.status || (data && data.success === false)) {
                throw new Error((data && data.message) || 'Failed to upload shop image');
            }
            if (refetch) await refetch();
        } catch (error: any) {
            alert(error.message || 'Failed to upload shop image');
        } finally {
            setIsUploading(false);
        }
    };

    // Fetch orders
    useEffect(() => {
        if (!token || !accountId) {
            setReceivables([]);
            setPayables([]);
            setOrdersLoading(false);
            return;
        }

        let active = true;

        const fetchOrders = async () => {
            setOrdersLoading(true);
            try {
                const params = new URLSearchParams({
                    limit: '10',
                    dateFrom: dateRange.startDate,
                    dateTo: dateRange.endDate,
                });
                const headers = {
                    Authorization: `Bearer ${token}`,
                    'x-crego-account-id': String(accountId || ''),
                    'x-crego-id': String(user.Crego_Id || ''),
                };

                const [receivablesRes, payablesRes] = await Promise.all([
                    fetch(`${API_URL}/orders?tab=receivables&${params.toString()}`, { headers }),
                    fetch(`${API_URL}/orders?tab=payables&${params.toString()}`, { headers }),
                ]);

                const [receivablesJson, payablesJson] = await Promise.all([receivablesRes.json(), payablesRes.json()]);

                if (!active) return;
                setReceivables(receivablesJson.success ? receivablesJson.data : []);
                setPayables(payablesJson.success ? payablesJson.data : []);
            } catch (error) {
                console.error('Overview orders fetch failed:', error);
                if (!active) return;
                setReceivables([]);
                setPayables([]);
            } finally {
                if (active) setOrdersLoading(false);
            }
        };

        fetchOrders();
        return () => {
            active = false;
        };
    }, [token, accountId, user?.Crego_Id, dateRange.startDate, dateRange.endDate, ordersRefreshKey]);

    useEffect(() => {
        if (filterLoading && !ordersLoading) {
            const timer = setTimeout(() => setFilterLoading(false), 300);
            return () => clearTimeout(timer);
        }
    }, [filterLoading, ordersLoading]);

    // --- Derived calculations (unchanged pure logic) ---
    const isBusiness = user?.Profile_Type === 'Business' || !!user?.Gstin;

    const filteredReceivables = useMemo(() => {
        const activeList = receivables.filter((order) => {
            const stage = order.rawData?.lifecycle_stage || order.lifecycleStage || order.chequeStage;
            return stage !== 'cancelled';
        });
        return sortDashboardOrders(
            activeList
                .map((order) => getDateFilteredOrder(order, dateRange.startDate, dateRange.endDate))
                .filter((order): order is DashboardOrder => Boolean(order))
        );
    }, [receivables, dateRange]);

    const filteredPayables = useMemo(() => {
        const activeList = payables.filter((order) => {
            const stage = order.rawData?.lifecycle_stage || order.lifecycleStage || order.chequeStage;
            return stage !== 'cancelled';
        });
        return sortDashboardOrders(
            activeList
                .map((order) => getDateFilteredOrder(order, dateRange.startDate, dateRange.endDate))
                .filter((order): order is DashboardOrder => Boolean(order))
        );
    }, [payables, dateRange]);

    const combinedOrders = useMemo(() => {
        return [
            ...filteredReceivables.map((o) => ({ ...o, orderType: 'receive' as const })),
            ...filteredPayables.map((o) => ({ ...o, orderType: 'send' as const })),
        ].sort((left, right) => {
            const leftDate = (getOrderPrimaryDepositDate(left) || safeParseDate(left.rawData?.pickup_date) || new Date(0)).getTime();
            const rightDate = (getOrderPrimaryDepositDate(right) || safeParseDate(right.rawData?.pickup_date) || new Date(0)).getTime();
            return rightDate - leftDate;
        });
    }, [filteredReceivables, filteredPayables]);

    const acceptOrders = useMemo(
        () =>
            combinedOrders.filter((order) => {
                const tab = order.orderType === 'send' ? 'payables' : 'receivables';
                return getDashboardRowActionState(order, tab, accountId).actions.includes('accept');
            }),
        [combinedOrders, accountId]
    );

    const uploadOrders = useMemo(
        () =>
            filteredPayables
                .map((order) => ({ ...order, orderType: 'send' as const }))
                .filter((order) => getDashboardRowActionState(order, 'payables', accountId).actions.includes('upload')),
        [filteredPayables, accountId]
    );

    const uploadChequesCount = useMemo(
        () => uploadOrders.reduce((sum, order) => sum + (order.numCheques || order.rawData?.num_cheques || 1), 0),
        [uploadOrders]
    );

    const profileChecklist = useMemo((): ChecklistItem[] => {
        const hasValue = (...values: unknown[]) => values.some((value) => {
            if (typeof value === 'string') return value.trim().length > 0;
            return Boolean(value);
        });

        const gst = user?.Gstin || user?.gst || currentAccount?.Gstin || currentAccount?.user?.Gstin || profile?.user?.Gstin;
        const aadhaar = user?.Aadhaar || user?.aadhaar || currentAccount?.Aadhaar || currentAccount?.user?.Aadhaar || profile?.Aadhaar || profile?.user?.Aadhaar;
        const hasIdentityVerification = isBusiness
            ? hasValue(gst?.gstin_number, gst?.gstin, gst?.bussiness_name, gst?.business_name, user?.gstin)
            : hasValue(
                aadhaar?.adhaar_no,
                aadhaar?.aadhar_no,
                aadhaar?.aadhaar_no,
                aadhaar?.full_name,
                aadhaar?.verified,
                user?.adhaar_no,
                user?.aadhar_no,
                user?.aadhaar_no,
                user?.aadhar_number,
                user?.aadhaar_number
            );
        const hasPhoneAndEmail = hasValue(user?.PhoneNumber, user?.phone_number) && hasValue(user?.email);

        const accountBanks = Array.isArray(currentAccount?.banks) && currentAccount.banks.length > 0;
        const profileBanks = Array.isArray(profile?.banks) && profile!.banks!.length > 0;
        const userBanks = Array.isArray(currentAccount?.user?.banks) && currentAccount.user.banks.length > 0;
        const singleBank = hasValue(profile?.bank, currentAccount?.bank, currentAccount?.user?.bank);
        const acctBanksCount = Number((currentAccount as any)?.banks_count || 0);
        const profBanksCount = Number((profile as any)?.banks_count || 0);
        const hasBankFlag = hasValue(
            currentAccount?.hasBank,
            currentAccount?.has_bank,
            profile?.hasBank,
            (profile as any)?.has_bank,
            acctBanksCount > 0,
            profBanksCount > 0
        );
        const hasBankAccount = accountBanks || profileBanks || userBanks || singleBank || hasBankFlag;

        const hasBookedFirstCheque = Boolean(
            (currentAccount as any)?.hasBookedFirstCheque ||
            (currentAccount as any)?.has_booked_first_cheque ||
            (currentAccount as any)?.hasOrders ||
            (profile as any)?.hasBookedFirstCheque ||
            (profile as any)?.has_booked_first_cheque ||
            (profile as any)?.hasOrders ||
            combinedOrders.length > 0 ||
            receivables.length > 0 ||
            payables.length > 0
        );

        return [
            { label: isBusiness ? 'GST Verification' : 'Aadhaar Verification', complete: hasIdentityVerification },
            { label: 'Mobile & Email Verification', complete: hasPhoneAndEmail },
            { label: 'Adding a Bank Account', complete: hasBankAccount },
            { label: 'Booking First Cheque pickup', complete: hasBookedFirstCheque },
        ];
    }, [combinedOrders.length, receivables.length, payables.length, currentAccount, profile, isBusiness, user?.Aadhaar, user?.Gstin, user?.PhoneNumber, user?.email]);

    const savedCtmScore = Number(user?.ctm_score ?? user?.ctmScore ?? currentAccount?.ctm_score ?? currentAccount?.ctmScore ?? 0);
    const [ctmScore, setCtmScore] = useState(savedCtmScore);
    useEffect(() => setCtmScore(savedCtmScore), [savedCtmScore]);

    const totalReceivables = useMemo(
        () =>
            receivables
                .filter((order) => order.rawData?.lifecycle_stage !== 'cancelled' && order.rawData?.payment_status === 'completed')
                .reduce((sum, order) => sum + parseCurrency(order.rawData?.total_amount ?? order.totalAmount), 0),
        [receivables]
    );

    const totalPayables = useMemo(
        () =>
            payables
                .filter((order) => order.rawData?.lifecycle_stage !== 'cancelled' && order.rawData?.payment_status === 'completed')
                .reduce((sum, order) => sum + parseCurrency(order.rawData?.total_amount ?? order.totalAmount), 0),
        [payables]
    );

    const weeklyReceivables = useMemo(() => {
        const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        return receivables
            .filter((o) => {
                const date = getOrderPrimaryDepositDate(o);
                return date ? date.getTime() >= oneWeekAgo : false;
            })
            .reduce((sum, o) => sum + parseCurrency(o.rawData?.total_amount ?? o.totalAmount), 0);
    }, [receivables]);

    const weeklyPayables = useMemo(() => {
        const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        return payables
            .filter((o) => {
                const date = getOrderPrimaryDepositDate(o);
                return date ? date.getTime() >= oneWeekAgo : false;
            })
            .reduce((sum, o) => sum + parseCurrency(o.rawData?.total_amount ?? o.totalAmount), 0);
    }, [payables]);

    const receivablesPreview = useMemo(() => filteredReceivables.slice(0, 3), [filteredReceivables]);
    const payablesPreview = useMemo(() => filteredPayables.slice(0, 3), [filteredPayables]);
    const receivablesChart = useMemo(() => getChartSeries(filteredReceivables), [filteredReceivables]);
    const payablesChart = useMemo(() => getChartSeries(filteredPayables), [filteredPayables]);
    const receivablesCounts = useMemo(() => getOrderStatusCounts(receivables), [receivables]);
    const payablesCounts = useMemo(() => getOrderStatusCounts(payables), [payables]);

    const refreshNotificationBadge = useCallback(() => {
        DeviceEventEmitter.emit('crego:notifications-updated');
    }, []);

    const refreshDashboardOrders = useCallback(() => {
        setOrdersRefreshKey((v) => v + 1);
        refreshNotificationBadge();
    }, [refreshNotificationBadge]);

    // Convert a DashboardOrder into the shape that OrderDetailsModal / EditOrderModal
    // expect (same as what the Orders tab passes as order.raw).
    const dashboardOrderToModalOrder = useCallback((order: DashboardOrder) => {
        const raw = order.rawData || {};
        return {
            // Top-level fields consumed by the modals
            orderId: order.orderId,
            orderNum: order.orderNum,
            orderType: order.orderType,
            totalAmount: order.totalAmount,
            numCheques: order.numCheques,
            depositDate: order.depositDate,
            chequeStage: order.chequeStage,
            chequeStageLabel: order.chequeStage,
            createdAt: raw.createdAt,
            // Full rawData nested inside, exactly as OrderDetailsModal reads it
            rawData: raw,
        };
    }, []);

    const handleViewDetails = (order: DashboardOrder, mode: DashboardDrawerMode = 'view') => {
        setIsExpanded(false);
        setBannerExpanded(false);

        // Mark notification as read
        const orderId = order.orderId;
        const authToken = token;
        if (authToken && orderId && accountId) {
            fetch(`${API_URL}/orders/notifications/mark-read`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                    'x-crego-account-id': String(accountId || ''),
                    'x-crego-id': String(user.Crego_Id || ''),
                },
                body: JSON.stringify({ orderId }),
            })
                .then(() => refreshNotificationBadge())
                .catch(() => {});
        }

        if (mode === 'edit') {
            setEditOrder(order);
        } else {
            setViewOrder(order);
            // Keep legacy drawer state in sync (used by handleDashboardAction routing)
            setDrawerOrder(order);
            setDrawerMode(mode);
            setDrawerOpen(true);
        }
    };

    const handleDashboardAction = async (order: DashboardOrder, action: string, mode: DashboardDrawerMode = 'view') => {
        const orderId = order.orderId;
        const raw = order.rawData || {};

        const runConfirmedAction = (title: string, message: string, onConfirm: () => Promise<void>) => {
            Alert.alert(title, message, [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Yes',
                    style: action === 'cancel' || action === 'reject' ? 'destructive' : 'default',
                    onPress: async () => {
                        try {
                            await onConfirm();
                            refreshDashboardOrders();
                        } catch (error: any) {
                            Alert.alert(title, error.response?.data?.message || error.message || 'Action failed. Please try again.');
                        }
                    },
                },
            ]);
        };

        if (action === 'cancel') {
            if (!orderId) return;
            runConfirmedAction('Cancel Order', 'Do you want to cancel this order? This action cannot be undone.', async () => {
                const response = await axiosClient.post(`/orders/${orderId}/cancel`, {
                    reason: 'Cancelled from mobile app',
                });
                if (!response.data?.success) throw new Error(response.data?.message || 'Failed to cancel order.');
            });
            return;
        }

        if (action === 'accept') {
            if (!orderId) return;
            if (hasPendingDashboardDateChangeRequest(order, accountId)) {
                handleViewDetails(order, 'details');
                return;
            }
            runConfirmedAction('Accept Order', 'Do you want to accept this cheque pickup request?', async () => {
                const response = await axiosClient.post(`/orders/${orderId}/accept`);
                if (!response.data?.success) throw new Error(response.data?.message || 'Failed to accept order.');
            });
            return;
        }

        if (action === 'reject') {
            if (!orderId) return;
            runConfirmedAction('Reject Request', 'Do you want to reject this request?', async () => {
                const response = await axiosClient.post(`/orders/${orderId}/reject-date-change`, {
                    reason: 'Rejected from mobile app',
                });
                if (!response.data?.success) throw new Error(response.data?.message || 'Failed to reject request.');
            });
            return;
        }

        if (action === 'pay') {
            if (!orderId) return;
            const amount = Number(raw.total_payable || 0);
            if (!amount) {
                Alert.alert('Pay Again', 'This order does not have a valid payable amount.');
                return;
            }
            runConfirmedAction('Pay Again', `Pay Rs ${amount.toFixed(2)} from your Crego wallet?`, async () => {
                const response = await axiosClient.post('/payments/pay-with-wallet', {
                    db_order_id: orderId,
                    amount,
                });
                if (!response.data?.success) throw new Error(response.data?.message || 'Payment failed.');
            });
            return;
        }

        if (action === 'download_label') {
            // NOTE: native file download requires expo-file-system + expo-sharing
            // (browser <a download> has no RN equivalent). Wire that up here.
            const shipmentId =
                order.rawData?.statusMeta?.shipmentId ||
                order.rawData?.delivery_metadata?.shiprocket_shipment_id ||
                order.rawData?.delivery_metadata?.shipment_id ||
                order.rawData?.delivery_metadata?.velocity_shipment_id ||
                order.rawData?.delivery_metadata?.awb_code ||
                order.rawData?.delivery_metadata?.velocity_order_id ||
                order.rawData?.delivery_metadata?.velocity_requested_order_id ||
                order.rawData?.statusMeta?.deliveryReference;
            const authToken = token;
            if (!authToken || !shipmentId || !canShowDashboardDownloadLabel(order)) return;

            try {
                const res = await fetch(`${API_URL}/v1/shipments/${shipmentId}/label`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        'Content-Type': 'application/json',
                        'x-crego-account-id': String(accountId || ''),
                        'x-crego-id': String(user?.Crego_Id || ''),
                    },
                    body: JSON.stringify({ shipment_id: String(shipmentId) }),
                });
                const json = await res.json();
                if (!json.success || !json.labelUrl) return;

                // TODO: replace with expo-file-system download + expo-sharing share sheet
                // Example:
                // const { uri } = await FileSystem.downloadAsync(json.labelUrl, FileSystem.documentDirectory + `${order.orderNum}-label.pdf`);
                // await Sharing.shareAsync(uri);

                refreshDashboardOrders();
            } catch (error) {
                console.error('Dashboard label download failed:', error);
            }
            return;
        }

        handleViewDetails(order, mode);
    };

    if (multiShopView && accounts.length > 1 && token) {
        // TODO: port MultiShopDashboard as its own RN screen and render/navigate to it here
        return (
            <View style={styles.center}>
                <Text>Multi-shop view goes here.</Text>
            </View>
        );
    }

    return (
        <View style={{ flex: 1, backgroundColor: COLORS.slate50 }}>
            <LoadingOverlay
                isVisible={ordersLoading || isUploading || filterLoading}
                title={ordersLoading ? 'Loading Dashboard' : isUploading ? 'Uploading Image...' : 'Filtering Results'}
                subtitle={
                    ordersLoading
                        ? 'Please wait while we fetch your data...'
                        : isUploading
                        ? 'Please wait while we update your profile...'
                        : 'Please wait while we update your data...'
                }
            />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <HeaderSection accountsCount={accounts.length} onMultiShopClick={() => setMultiShopView(true)} />

                <NotificationBanner
                    acceptCount={acceptOrders.length}
                    uploadOrdersCount={uploadOrders.length}
                    uploadChequesCount={uploadChequesCount}
                    isExpanded={bannerExpanded}
                    onViewAll={() => setBannerExpanded((p) => !p)}
                    expandedContent={
                        bannerExpanded ? (
                            <View style={styles.bannerExpanded}>
                                {[...acceptOrders, ...uploadOrders].map((order, i) => {
                                    const tab = order.orderType === 'send' ? 'payables' : 'receivables';
                                    const actionState = getDashboardRowActionState(order, tab, accountId);
                                    return (
                                        <TouchableOpacity
                                            key={`${order.orderId}-${i}`}
                                            style={styles.bannerRow}
                                            activeOpacity={0.7}
                                            onPress={() => handleViewDetails(order, getDashboardActionMode(
                                                actionState.actions.includes('edit') ? 'edit' : 'details',
                                                actionState
                                            ))}
                                        >
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.bannerCustomer}>{order.customerName}</Text>
                                                <Text style={styles.bannerOrderNum}>
                                                    Order #{order.orderNum || order.orderId?.replace(/-/g, '').substring(0, 15).toUpperCase() || '-'}
                                                </Text>
                                            </View>
                                            <Text style={styles.bannerChevron}>›</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        ) : undefined
                    }
                />

                <ProfileCard
                    loading={loading || false}
                    isBusiness={isBusiness}
                    user={user}
                    onProfileImageUpload={handleProfileImageUpload}
                    onShopImageUpload={handleShopImageUpload}
                    isUploading={isUploading}
                />

                <QuickActions />

                <CTMCard score={ctmScore} combinedOrdersLength={combinedOrders.length} />
                <ChecklistCard items={profileChecklist} />
                <StatsCards
                    totalReceivables={totalReceivables}
                    totalPayables={totalPayables}
                    weeklyReceivables={weeklyReceivables}
                    weeklyPayables={weeklyPayables}
                    receivablesOrdersCount={receivables.length}
                    payablesOrdersCount={payables.length}
                />

                {/* Receivables */}
                <View style={styles.tableCard}>
                    <View
                        style={[styles.tableHeader, { backgroundColor: COLORS.successBg }]}
                        onTouchEnd={() => {
                            setExpandedTab('receivables');
                            setIsExpanded(true);
                            setModalPage(0);
                        }}
                    >
                        <Text style={styles.tableHeaderText}>Cheque Receivables</Text>
                    </View>
                    <ChequesTable orders={receivablesPreview} tab="receivables" loading={ordersLoading} accountId={accountId} onAction={handleDashboardAction} />
                </View>

                {/* Payables */}
                <View style={styles.tableCard}>
                    <View
                        style={[styles.tableHeader, { backgroundColor: COLORS.dangerBg }]}
                        onTouchEnd={() => {
                            setExpandedTab('payables');
                            setIsExpanded(true);
                            setModalPage(0);
                        }}
                    >
                        <Text style={styles.tableHeaderText}>Cheque Payables</Text>
                    </View>
                    <ChequesTable orders={payablesPreview} tab="payables" loading={ordersLoading} accountId={accountId} onAction={handleDashboardAction} />
                </View>

                <BarChart title="Receivables by Months" series={receivablesChart} barColor={COLORS.chartGreen} statusCounts={receivablesCounts} totalOrders={receivables.length} />
                <BarChart title="Payables by Months" series={payablesChart} barColor={COLORS.red} statusCounts={payablesCounts} totalOrders={payables.length} />
            </ScrollView>

            {/* Expanded modal */}
            <Modal visible={isExpanded} animationType="slide" onRequestClose={() => setIsExpanded(false)}>
                <View style={styles.modalWrap}>
                    <View style={styles.modalHeaderRow}>
                        <Text style={styles.modalTitle}>Cheques Overview</Text>
                    </View>
                    <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
                        <SearchToolbar showClose onExpand={() => setIsExpanded(false)} />
                    </View>

                    <ScrollView style={{ paddingHorizontal: 16 }}>
                        {expandedTab === 'receivables' && (
                            <>
                                <View style={[styles.tableHeader, { backgroundColor: COLORS.successBg, marginBottom: 12 }]}>
                                    <Text style={styles.tableHeaderText}>Cheque Receivables ({filteredReceivables.length})</Text>
                                </View>
                                <ChequesTable
                                    orders={filteredReceivables.slice(modalPage * modalRowsPerPage, modalPage * modalRowsPerPage + modalRowsPerPage)}
                                    tab="receivables"
                                    loading={ordersLoading}
                                    accountId={accountId}
                                    onAction={handleDashboardAction}
                                />
                                <Pagination count={filteredReceivables.length} page={modalPage} rowsPerPage={modalRowsPerPage} onPageChange={setModalPage} />
                            </>
                        )}

                        {expandedTab === 'payables' && (
                            <>
                                <View style={[styles.tableHeader, { backgroundColor: COLORS.dangerBg, marginBottom: 12 }]}>
                                    <Text style={styles.tableHeaderText}>Cheque Payables ({filteredPayables.length})</Text>
                                </View>
                                <ChequesTable
                                    orders={filteredPayables.slice(modalPage * modalRowsPerPage, modalPage * modalRowsPerPage + modalRowsPerPage)}
                                    tab="payables"
                                    loading={ordersLoading}
                                    accountId={accountId}
                                    onAction={handleDashboardAction}
                                />
                                <Pagination count={filteredPayables.length} page={modalPage} rowsPerPage={modalRowsPerPage} onPageChange={setModalPage} />
                            </>
                        )}
                    </ScrollView>
                </View>
            </Modal>

            {/* View modal — always mounted, shown via viewOrder state */}
            <OrderDetailsModal
                visible={!!viewOrder}
                order={viewOrder ? dashboardOrderToModalOrder(viewOrder) : null}
                cancelFeeAmount={undefined}
                onClose={() => {
                    setViewOrder(null);
                    setDrawerOpen(false);
                }}
                onEditPress={() => {
                    const order = viewOrder;
                    setViewOrder(null);
                    setDrawerOpen(false);
                    if (order) setEditOrder(order);
                }}
            />

            {/* Edit modal — always mounted, shown via editOrder state */}
            <EditOrderModal
                key={editOrder?.orderId}
                visible={!!editOrder}
                order={editOrder ? dashboardOrderToModalOrder(editOrder) : null}
                onClose={() => setEditOrder(null)}
                onSaved={() => {
                    setEditOrder(null);
                    refreshDashboardOrders();
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    content: { padding: 16, gap: 4 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    tableCard: {
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.slate200,
        overflow: 'hidden',
        marginBottom: 12,
    },
    tableHeader: { paddingVertical: 10, paddingHorizontal: 14 },
    tableHeaderText: { fontSize: 13, fontWeight: '700', color: COLORS.slate900 },
    bannerExpanded: {
        borderWidth: 1,
        borderColor: COLORS.bannerBorder,
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 8,
    },
    bannerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#fee2cc',
    },
    bannerCustomer: { fontSize: 12, fontWeight: '600', color: COLORS.slate900 },
    bannerOrderNum: { fontSize: 11, color: COLORS.slate500 },
    bannerChevron: { fontSize: 18, fontWeight: '700', color: '#EA580C', marginLeft: 8 },
    modalWrap: { flex: 1, backgroundColor: COLORS.slate50, paddingTop: 16 },
    modalHeaderRow: { paddingHorizontal: 16, marginBottom: 12 },
    modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.slate900 },
});

export default DashboardScreen;
