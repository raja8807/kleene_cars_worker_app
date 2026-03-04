import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, RefreshControl, SectionList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { supabase } from '../lib/supabase';
import { Colors } from '../styles/colors';
import axios from 'axios';

import { useFocusEffect } from '@react-navigation/native';
import OrderCard from '../components/OrderCard';

const DashboardScreen = () => {
    const { userData, session } = useAuth();
    const { isTracking, startTracking, stopTracking } = useLocation();

    const [orders, setOrders] = useState([]);
    const [isAvailable, setIsAvailable] = useState(userData?.status === 'Active');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updatingParams, setUpdatingParams] = useState(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);


    const fetchDashboardData = async () => {
        if (!userData?.id) return;

        try {
            const workerId = userData.id;

            // 1. Fetch Availability from DB
            const { data: workerData, error: workerError } = await supabase
                .from('workers')
                .select('status')
                .eq('auth_user_id', workerId)
                .single();

            if (!workerError && workerData) {
                setIsAvailable(workerData.status === 'Active');
            }


            // 2. Fetch ALL assigned orders
            const { data: assignmentsData, error: assignmentsError } = await supabase
                .from('worker_assignments')
                .select('orders!inner(*, users(*), vehicles(*), addresses(*), order_items(*))')
                .eq('worker_id', workerId);


            if (assignmentsError) throw assignmentsError;

            // Flatten and Sort
            const allOrders = (assignmentsData || [])
                .map(item => item.orders)
                .sort((a, b) => {
                    const dateA = new Date(`${a.scheduled_date}T${a.scheduled_time || '00:00'}`);
                    const dateB = new Date(`${b.scheduled_date}T${b.scheduled_time || '00:00'}`);
                    return dateA - dateB;
                });

            setOrders(allOrders);




        } catch (error) {
            console.log('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchDashboardData();
        }, [userData]) // Depend on userData to trigger when profile loads
    );

    useEffect(() => {
        if (isAvailable) {
            startTracking();
        } else {
            stopTracking();
        }
    }, [isAvailable]);

    const onRefresh = () => {
        setRefreshing(true);
        // Ensure we re-fetch if userData is there
        if (userData?.id) fetchDashboardData();
    };

    const toggleAvailability = async () => {
        if (!session || !userData) return;

        const newStatus = isAvailable ? 'Inactive' : 'Active';
        setIsUpdatingStatus(true);

        try {
            const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;
            await axios.put(`${EXPO_PUBLIC_API_URL}/api/workers/status`,
                { status: newStatus },
                { headers: { Authorization: `Bearer ${session.access_token}` } }
            );

            setIsAvailable(!isAvailable);
        } catch (error) {
            console.log('Error toggling status:', error);
            Alert.alert('Error', 'Could not update your availability status. Please try again.');
        } finally {
            setIsUpdatingStatus(false);
        }
    };



    const handleStatusUpdate = async (orderId, newStatus) => {
        if (!session) return;
        setUpdatingParams({ orderId, status: newStatus });
        try {
            const updateData = { status: newStatus };
            if (newStatus === 'Completed') {
                updateData.completed_at = new Date().toISOString();
            }

            const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;
            await axios.put(`${EXPO_PUBLIC_API_URL}/api/orders/${orderId}`,
                updateData,
                { headers: { Authorization: `Bearer ${session.access_token}` } }
            );

            await fetchDashboardData();
            Alert.alert('Success', 'Customer notified that you have reached the location.');
        } catch (error) {
            console.log('Error updating status:', error.message);
            Alert.alert('Error', 'Could not update status');
        } finally {
            setUpdatingParams(null);
        }
    };

    // Prepare Sections for List
    const sections = [
        { title: 'New Assigned', data: orders.filter(o => o.status === 'Worker Assigned' || o.status === 'Assigned') },
        { title: 'Reached Location', data: orders.filter(o => o.status === 'Worker Reached Location' || o.status === 'Reached Location') },
        { title: 'Service Ongoing', data: orders.filter(o => o.status === 'Service Ongoing' || o.status === 'Ongoing') },
    ].filter(s => s.data.length > 0);



    const renderHeader = () => (
        <View>

            <View style={styles.header}>

                <View>
                    <Text style={styles.greeting}>Hello, {userData?.name || 'Worker'}</Text>
                    <Text style={styles.date}>{new Date().toDateString()}</Text>
                </View>
                <View style={styles.availabilityContainer}>
                    <Text style={[styles.availabilityText, { color: isAvailable ? Colors.success : Colors.text.secondary }]}>
                        {isAvailable ? 'Online' : 'Offline'}
                    </Text>
                    <Switch
                        value={isAvailable}
                        onValueChange={toggleAvailability}
                        disabled={isUpdatingStatus}
                        trackColor={{ false: Colors.gray[200], true: Colors.success }}
                        thumbColor={'#fff'}
                    />

                </View>
            </View>
        </View>
    );

    const renderSectionHeader = ({ section: { title } }) => (
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{title}</Text>
        </View>
    );

    const renderItem = ({ item }) => (
        <OrderCard
            order={item}
            onStatusUpdate={handleStatusUpdate}
            isUpdating={updatingParams?.orderId === item.id}
        />
    );

    return (
        <SafeAreaView style={styles.container}>
            <SectionList
                sections={sections}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderItem}
                renderSectionHeader={renderSectionHeader}
                ListHeaderComponent={renderHeader}
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                stickySectionHeadersEnabled={false}
                ListEmptyComponent={() => (
                    !loading && sections.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyText}>No new assignments.</Text>
                        </View>
                    ) : null
                )}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        paddingBottom: 16,
        backgroundColor: Colors.background, // Changed to merge background
    },
    greeting: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    date: {
        fontSize: 14,
        color: Colors.text.secondary,
        marginTop: 4,
    },
    availabilityContainer: {
        alignItems: 'flex-end',
    },
    availabilityText: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    content: {
        paddingBottom: 24,
    },

    sectionTitleContainer: {
        paddingHorizontal: 16,
        marginBottom: 8,
    },
    listTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    sectionHeader: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: Colors.background, // Sticky header bg if enabled, but disabled here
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
        padding: 32,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: Colors.text.secondary,
    },
});

export default DashboardScreen;
