import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, Alert, Linking, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../styles/colors';

// Internal Components
import OrderHeader from './OrderDetailsScreen/components/OrderHeader';
import CustomerRating from './OrderDetailsScreen/components/CustomerRating';
import CustomerInfo from './OrderDetailsScreen/components/CustomerInfo';
import LocationInfo from './OrderDetailsScreen/components/LocationInfo';
import ServiceInfo from './OrderDetailsScreen/components/ServiceInfo';
import OrderItemsSection from './OrderDetailsScreen/components/OrderItemsSection';
import EvidenceSection from './OrderDetailsScreen/components/EvidenceSection';
import OrderFooter from './OrderDetailsScreen/components/OrderFooter';
import ImageUploadModal from './OrderDetailsScreen/components/ImageUploadModal';

const OrderDetailsScreen = ({ route, navigation }) => {
    const [order, setOrder] = useState(route.params.order);
    const [updating, setUpdating] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);
    const [selectedImages, setSelectedImages] = useState([]);

    // Evidence State
    const [evidence, setEvidence] = useState({ before: [], after: [] });
    const [loadingEvidence, setLoadingEvidence] = useState(false);

    // Rating State
    const [ratingData, setRatingData] = useState(null);
    const [loadingRating, setLoadingRating] = useState(false);

    const {
        id,
        status,
        scheduled_date,
        scheduled_time,
        users,
        vehicles,
        addresses,
        order_items,
        total_amount,
        payment_method
    } = order;

    // Fetch Evidence and Rating on Mount
    useEffect(() => {
        fetchEvidence();
        if (status === 'Completed') {
            fetchOrderRating();
        }
    }, [id, status]);

    const fetchEvidence = async () => {
        setLoadingEvidence(true);
        try {
            const { data, error } = await supabase
                .from('order_evidence')
                .select('*')
                .eq('order_id', id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const evidenceMap = { before: [], after: [] };
            data.forEach(item => {
                if (item.evidence_type === 'before') evidenceMap.before.push(item);
                if (item.evidence_type === 'after') evidenceMap.after.push(item);
            });
            setEvidence(evidenceMap);
        } catch (error) {
            console.log('Error fetching evidence:', error);
        } finally {
            setLoadingEvidence(false);
        }
    };

    const fetchOrderRating = async () => {
        setLoadingRating(true);
        try {
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated");

            console.log('ok-->>');

            const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;
            const response = await fetch(`${EXPO_PUBLIC_API_URL}/api/ratings/order/${id}`, {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                setRatingData(data);
            }
        } catch (error) {
            console.log('Error fetching rating:', error);
        } finally {
            setLoadingRating(false);
        }
    };

    const handleCall = () => {
        const phone = users?.phone;
        if (phone) {
            Linking.openURL(`tel:${phone}`);
        }
    };

    const handleDirections = () => {
        const lat = addresses?.latitude;
        const lng = addresses?.longitude;
        const customerName = users?.full_name || 'Destination';
        const addressText = [addresses?.house, addresses?.street, addresses?.area, addresses?.city].filter(Boolean).join(', ');
        const label = encodeURIComponent(customerName);

        let url = '';

        if (lat && lng) {
            const latLng = `${lat},${lng}`;
            url = Platform.select({
                ios: `maps:0,0?q=${label}&ll=${latLng}`,
                android: `geo:0,0?q=${latLng}(${label})`,
            });
        } else {
            const query = encodeURIComponent(addressText);
            url = Platform.select({
                ios: `maps:0,0?q=${query}`,
                android: `geo:0,0?q=${query}`,
            });
        }

        Linking.openURL(url);
    };

    const getNextAction = () => {
        switch (status) {
            case 'Worker Assigned': return { label: 'I Have Reached', nextStatus: 'Worker Reached Location', color: Colors.primary };
            case 'Worker Reached Location': return { label: 'Start Service', nextStatus: 'Service Ongoing', color: Colors.secondary, requiresImage: true, imageLabel: 'Before Service', evidenceType: 'before' };
            case 'Service Ongoing': return { label: 'Complete Service', nextStatus: 'Completed', color: Colors.success, requiresImage: true, imageLabel: 'After Service', evidenceType: 'after' };
            case 'Completed': return { label: 'Initiate Payment', nextStatus: 'Initiate Payment', color: Colors.primary };
            default: return null;
        }
    };

    const action = getNextAction();

    const notifyReached = async () => {
        setUpdating(true);
        try {
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated");

            const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;
            const response = await fetch(`${EXPO_PUBLIC_API_URL}/api/orders/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ status: 'Worker Reached Location' })
            });

            if (!response.ok) throw new Error('Failed to notify customer');

            if (status === 'Worker Assigned' || status === 'Assigned') {
                setOrder(prev => ({ ...prev, status: 'Worker Reached Location' }));
            }

            Alert.alert('Success', 'Customer notified that you have reached the location.');
        } catch (error) {
            console.log('Error notifying reached:', error);
            Alert.alert('Error', 'Could not notify customer.');
        } finally {
            setUpdating(false);
        }
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.5,
            allowsMultipleSelection: true,
            selectionLimit: 5
        });

        if (!result.canceled) {
            const newUris = result.assets.map(asset => asset.uri);
            setSelectedImages(prev => [...prev, ...newUris]);
        }
    };

    const takePhoto = async () => {
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

        if (permissionResult.granted === false) {
            Alert.alert("Permission to access camera is required!");
            return;
        }

        let result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
        });

        if (!result.canceled) {
            setSelectedImages(prev => [...prev, result.assets[0].uri]);
        }
    };

    const removeImage = (indexToRemove) => {
        setSelectedImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const uploadImage = async (uri) => {
        try {
            const response = await fetch(uri);
            const blob = await response.blob();
            const arrayBuffer = await new Response(blob).arrayBuffer();

            const fileExt = uri.split('.').pop();
            const fileName = `${id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
            const filePath = `${fileName}`;

            const { data, error } = await supabase.storage
                .from('service-evidence')
                .upload(filePath, arrayBuffer, {
                    contentType: blob.type || 'image/jpeg',
                });

            if (error) throw error;

            const { data: { publicUrl } } = supabase.storage
                .from('service-evidence')
                .getPublicUrl(filePath);

            return publicUrl;
        } catch (error) {
            console.log('Error uploading image:', error);
            throw error;
        }
    };

    const initiateStatusUpdate = () => {
        if (!action) return;

        if (action.nextStatus === 'Initiate Payment') {
            navigation.navigate('PaymentInitiation', { order });
        } else if (action.requiresImage) {
            setPendingAction(action);
            setModalVisible(true);
        } else {
            performStatusUpdate(action.nextStatus);
        }
    };

    const confirmImageUpload = async () => {
        if (selectedImages.length === 0) {
            Alert.alert('Required', 'Please upload at least one image to proceed.');
            return;
        }

        setUpdating(true);
        try {
            const uploadPromises = selectedImages.map(uri => uploadImage(uri));
            const imageUrls = await Promise.all(uploadPromises);

            const evidenceData = imageUrls.map(url => ({
                order_id: id,
                image_url: url,
                evidence_type: pendingAction.evidenceType
            }));

            const { error: evidenceError } = await supabase
                .from('order_evidence')
                .insert(evidenceData);

            if (evidenceError) throw evidenceError;

            await performStatusUpdate(pendingAction.nextStatus);
            fetchEvidence();

            setModalVisible(false);
            setSelectedImages([]);
            setPendingAction(null);
        } catch (error) {
            console.log('Error in confirmImageUpload:', error);
            Alert.alert('Error', 'Failed to upload images. Please try again.');
        } finally {
            setUpdating(false);
        }
    };

    const performStatusUpdate = async (newStatus) => {
        setUpdating(true);
        try {
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated");

            const updateData = { status: newStatus };
            if (newStatus === 'Completed') {
                updateData.completed_at = new Date().toISOString();
            }

            const apiUrl = `${process.env.EXPO_PUBLIC_API_URL}/api/orders/${id}`;

            const response = await fetch(apiUrl, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify(updateData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to update order status');
            }

            setOrder(prev => ({ ...prev, status: newStatus }));
            Alert.alert('Success', `Order status updated to ${newStatus}`);
        } catch (error) {
            console.log('Error updating status:', error.message);
            Alert.alert('Error', 'Could not update status');
        } finally {
            setUpdating(false);
        }
    };

    const vehicleText = vehicles ? `${vehicles.brand} ${vehicles.model} (${vehicles.number})` : 'Vehicle info not available';
    const addressText = [addresses?.house, addresses?.street, addresses?.area, addresses?.city].filter(Boolean).join(', ');
    const scheduleText = `${new Date(scheduled_date).toDateString()} at ${scheduled_time}`;

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <OrderHeader
                    id={id}
                    status={status}
                    total_amount={total_amount}
                    payment_method={payment_method}
                />

                <CustomerRating ratingData={ratingData} />

                <CustomerInfo
                    name={users?.full_name}
                    phone={users?.phone}
                    onCall={handleCall}
                />

                <LocationInfo
                    address={addressText}
                    onDirections={handleDirections}
                />

                <ServiceInfo
                    vehicle={vehicleText}
                    schedule={scheduleText}
                />

                <OrderItemsSection items={order_items} />

                <EvidenceSection title="Before Service Evidence" images={evidence.before} />
                <EvidenceSection title="After Service Evidence" images={evidence.after} />
            </ScrollView>

            <OrderFooter
                action={action}
                status={status}
                updating={updating}
                onNotifyReached={notifyReached}
                onMainAction={initiateStatusUpdate}
            />

            <ImageUploadModal
                visible={modalVisible}
                onClose={() => {
                    setModalVisible(false);
                    setSelectedImages([]);
                    setPendingAction(null);
                }}
                onTakePhoto={takePhoto}
                onPickImage={pickImage}
                onConfirm={confirmImageUpload}
                onRemoveImage={removeImage}
                selectedImages={selectedImages}
                updating={updating}
                pendingAction={pendingAction}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 110,
    },
});

export default OrderDetailsScreen;
