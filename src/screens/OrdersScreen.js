import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert, SectionList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Colors } from '../styles/colors';
import { useFocusEffect } from '@react-navigation/native';
import OrderCard from '../components/OrderCard';
import { calculateOrderPrice } from '../utils/priceHelpers';


const OrdersScreen = () => {
    const { userData } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updatingParams, setUpdatingParams] = useState(null); // { orderId, status }

    const fetchOrders = async () => {
        if (!userData?.id) return;

        try {
            // 1. Fetch base order data
            const { data: assignments, error: assignmentsError } = await supabase
                .from('worker_assignments')
                .select('orders!inner(*, users(*), vehicles(*), addresses(*), order_items(*))')
                .eq('worker_id', userData.id);

            if (assignmentsError) throw assignmentsError;

            let formattedOrders = (assignments || []).map(item => item.orders);

            // 2. Fetch service details for all order items to calculate resource charges
            const serviceIds = [...new Set(
                formattedOrders.flatMap(o =>
                    (o.order_items || [])
                        .filter(oi => oi.item_type === 'service')
                        .map(oi => oi.item_id)
                )
            )];

            if (serviceIds.length > 0) {
                const { data: services, error: servicesError } = await supabase
                    .from('services')
                    .select('*')
                    .in('id', serviceIds);

                if (!servicesError && services) {
                    const servicesMap = services.reduce((acc, s) => ({ ...acc, [s.id]: s }), {});

                    // Attach ServiceDetail to items
                    formattedOrders = formattedOrders.map(order => ({
                        ...order,
                        order_items: (order.order_items || []).map(oi => ({
                            ...oi,
                            ServiceDetail: oi.item_type === 'service' ? servicesMap[oi.item_id] : null
                        }))
                    }));
                }
            }

            // 3. Calculate totals and sort
            formattedOrders = formattedOrders
                .map(order => {
                    const { totalAmount } = calculateOrderPrice(order);
                    return { ...order, totalAmount };
                })
                .sort((a, b) => {
                    const dateA = new Date(`${a.scheduled_date}T${a.scheduled_time || '00:00'}`);
                    const dateB = new Date(`${b.scheduled_date}T${b.scheduled_time || '00:00'}`);
                    return dateA - dateB;
                });

            setOrders(formattedOrders);
        } catch (error) {
            console.log('Error fetching orders:', error.message);
            Alert.alert('Error', 'Could not fetch orders');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchOrders();
        }, [userData])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const handleStatusUpdate = async (orderId, newStatus) => {
        setUpdatingParams({ orderId, status: newStatus });
        try {
            const updateData = { status: newStatus };
            if (newStatus === 'Completed') {
                updateData.completed_at = new Date().toISOString();
            }

            const { error } = await supabase
                .from('orders')
                .update(updateData)
                .eq('id', orderId);

            if (error) throw error;

            // Optimistic update or refetch
            fetchOrders();
        } catch (error) {
            console.log('Error updating status:', error.message);
            Alert.alert('Error', 'Could not update status');
        } finally {
            setUpdatingParams(null);
        }
    };

    const sections = [
        {
            title: 'New Assigned',
            data: orders.filter(o => o.status === 'Worker Assigned'),
        },
        {
            title: 'Reached Location',
            data: orders.filter(o => o.status === 'Worker Reached Location'),
        },
        {
            title: 'Service Ongoing',
            data: orders.filter(o => o.status === 'Service Ongoing'),
        },
        {
            title: 'Completed',
            data: orders.filter(o => o.status === 'Completed'),
        },
    ].filter(section => section.data.length > 0);

    const renderSectionHeader = ({ section: { title } }) => (
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{title}</Text>
        </View>
    );

    const renderItem = ({ item }) => (
        <OrderCard
            order={item}
        />
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.titleContainer}>
                <Text style={styles.title}>My Orders</Text>
            </View>

            {orders.length === 0 && !loading ? (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No orders assigned yet.</Text>
                </View>
            ) : (
                <SectionList
                    sections={sections}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderItem}
                    renderSectionHeader={renderSectionHeader}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    stickySectionHeadersEnabled={false}
                />
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    titleContainer: {
        padding: 16,
        backgroundColor: Colors.card,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    listContent: {
        padding: 0,
    },
    sectionHeader: {
        padding: 12,
        marginBottom: 8,

    },
    sectionHeaderText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text.primary,
        borderBottomWidth: 2,
        borderBottomColor: Colors.text.primary,
        alignSelf: 'flex-start',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: Colors.text.secondary,
    },
});

export default OrdersScreen;
