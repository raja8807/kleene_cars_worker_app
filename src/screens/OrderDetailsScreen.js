import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Platform, Alert, ActivityIndicator, Image, Modal, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../styles/colors';
import { supabase } from '../lib/supabase';
import * as ImagePicker from 'expo-image-picker';

const OrderDetailsScreen = ({ route, navigation }) => {
    const [order, setOrder] = useState(route.params.order);
    const [updating, setUpdating] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);
    const [selectedImages, setSelectedImages] = useState([]); // Array of URIs

    // Evidence State
    const [evidence, setEvidence] = useState({ before: [], after: [] });
    const [loadingEvidence, setLoadingEvidence] = useState(false);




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

    // console.log(order_items);


    // [{"created_at": "2026-03-02T07:12:03.465778+00:00", "electricity_available": false, "id": "11000a50-f05f-4167-bb03-15f3c4b4635d", "image": "https://qvrcnwysdmzysggaaipz.supabase.co/storage/v1/object/public/catalog/services/1772434865761-505.jpg", "item_id": "6840fe7d-5e57-4cc3-b506-57bbaa3650b7", "item_type": "service", "name": "Polish wah", "order_id": "ee30d219-eba0-4f2c-9c2e-edfc9f8f4bd2", "price": 900, "quantity": 1, "water_available": true}, {"created_at": "2026-03-02T07:12:03.465778+00:00", "electricity_available": null, "id": "05d3f5ac-1ca1-4783-a1cd-37e7c21aca70", "image": "https://qvrcnwysdmzysggaaipz.supabase.co/storage/v1/object/public/catalog/categories/1770640611180-432.jpg", "item_id": "0359ae5c-e266-42d7-85a6-374e850976be", "item_type": "service", "name": "Ceramic Coating", "order_id": "ee30d219-eba0-4f2c-9c2e-edfc9f8f4bd2", "price": 3999, "quantity": 1, "water_available": null}, {"created_at": "2026-03-02T07:12:03.465778+00:00", "electricity_available": null, "id": "7f7d7a83-86d6-4cbe-8693-3224e0c6b469", "image": "https://qvrcnwysdmzysggaaipz.supabase.co/storage/v1/object/public/catalog/categories/1770640611180-432.jpg", "item_id": "ccd7b686-daa4-4008-b020-f0ce1ee629a7", "item_type": "service", "name": "Premium Foam Wash", "order_id": "ee30d219-eba0-4f2c-9c2e-edfc9f8f4bd2", "price": 399, "quantity": 1, "water_available": true}, {"created_at": "2026-03-02T07:12:03.465778+00:00", "electricity_available": null, "id": "f7cc3918-0c1b-4c42-b6ab-5f7b88e07c19", "image": "https://qvrcnwysdmzysggaaipz.supabase.co/storage/v1/object/public/catalog/categories/1770640611180-432.jpg", "item_id": "73515385-3851-403e-894c-377334d526d1", "item_type": "service", "name": "Interior Deep Clean", "order_id": "ee30d219-eba0-4f2c-9c2e-edfc9f8f4bd2", "price": 899, "quantity": 1, "water_available": null}]


    // Fetch Evidence on Mount
    useEffect(() => {
        fetchEvidence();
    }, [id]);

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

    const customerName = users?.full_name || 'Guest Customer';
    const customerPhone = users?.phone;
    const vehicleText = vehicles ? `${vehicles.brand} ${vehicles.model} (${vehicles.number})` : 'Vehicle info not available';
    const addressText = addresses ?
        [addresses.house, addresses.street, addresses.area, addresses.city].filter(Boolean).join(', ')
        : 'Address not available';
    const serviceText = order_items?.map(item => item.name).join(', ') || 'Service not specified';

    const handleCall = () => {
        if (customerPhone) {
            Linking.openURL(`tel:${customerPhone}`);
        }
    };

    const handleDirections = () => {
        const lat = addresses?.latitude;
        const lng = addresses?.longitude;
        const label = encodeURIComponent(customerName || 'Destination');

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
            // 1. Upload all images
            const uploadPromises = selectedImages.map(uri => uploadImage(uri));
            const imageUrls = await Promise.all(uploadPromises);

            // 2. Insert into order_evidence table
            const evidenceData = imageUrls.map(url => ({
                order_id: id,
                image_url: url,
                evidence_type: pendingAction.evidenceType
            }));

            const { error: evidenceError } = await supabase
                .from('order_evidence')
                .insert(evidenceData);

            if (evidenceError) throw evidenceError;

            // 3. Update Status
            await performStatusUpdate(pendingAction.nextStatus);

            // Refetch evidence to show new images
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
            if (sessionError || !session) {
                throw new Error("User not authenticated");
            }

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

            // Update local state to reflect change immediately
            setOrder(prev => ({
                ...prev,
                status: newStatus
            }));

            Alert.alert('Success', `Order status updated to ${newStatus}`);
        } catch (error) {
            console.log('Error updating status:', error.message);
            Alert.alert('Error', 'Could not update status');
        } finally {
            setUpdating(false);
        }
    };

    const DetailItem = ({ icon, label, value, action, actionIcon }) => (
        <View style={styles.detailRow}>
            <View style={styles.iconContainer}>
                <Ionicons name={icon} size={20} color={Colors.primary} />
            </View>
            <View style={styles.contentContainer}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.value}>{value}</Text>
            </View>
            {action && (
                <TouchableOpacity style={styles.actionButton} onPress={action}>
                    <Ionicons name={actionIcon} size={20} color={Colors.primary} />
                </TouchableOpacity>
            )}
        </View>
    );

    const OrderItem = ({ icon, item }) => (
        <View style={styles.detailRow}>
            <View style={styles.iconContainer}>
                <Ionicons name={icon} size={20} color={Colors.primary} />
            </View>
            <View style={styles.contentContainer}>
                <Text style={styles.value}>{item.item_type} - {item.name} x {item.quantity} </Text>

                <Text style={styles.label}>Water Available: {item.water_available ? 'Yes' : 'No'}</Text>
                <Text style={styles.label}>Electricity Available: {item.electricity_available ? 'Yes' : 'No'}</Text>
                <Text style={styles.value}>₹{item.price}/-</Text>
            </View>
        </View>
    );

    const renderImageItem = ({ item, index }) => (
        <View style={styles.imageWrapper}>
            <Image source={{ uri: item }} style={styles.previewImage} />
            <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => removeImage(index)}
                disabled={updating}
            >
                <Ionicons name="close-circle" size={24} color={Colors.error} />
            </TouchableOpacity>
        </View>
    );

    const renderEvidenceSection = (title, images) => {
        if (!images || images.length === 0) return null;
        return (
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>{title}</Text>
                <FlatList
                    data={images}
                    keyExtractor={item => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item }) => (
                        <View style={styles.evidenceImageWrapper}>
                            <Image source={{ uri: item.image_url }} style={styles.evidenceImage} />
                        </View>
                    )}
                    contentContainerStyle={styles.evidenceList}
                />
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Header Section */}
                <View style={styles.headerCard}>
                    <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>{status}</Text>
                    </View>
                    <Text style={styles.orderId}>Order #{id.slice(0, 8).toUpperCase()}</Text>
                    <Text style={styles.amount}>Total: ₹{total_amount || '0'}</Text>
                    <Text style={styles.paymentMethod}>{payment_method || 'Cash'}</Text>
                </View>

                {/* Evidence Sections */}
                {renderEvidenceSection('Before Service Evidence', evidence.before)}
                {renderEvidenceSection('After Service Evidence', evidence.after)}

                {/* Customer Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Customer Details</Text>
                    <DetailItem
                        icon="person"
                        label="Name"
                        value={customerName}
                    />
                    <DetailItem
                        icon="call"
                        label="Phone"
                        value={customerPhone || 'N/A'}
                        action={customerPhone ? handleCall : null}
                        actionIcon="call"
                    />
                </View>

                {/* Location Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Location</Text>
                    <DetailItem
                        icon="location"
                        label="Address"
                        value={addressText}
                        action={handleDirections}
                        actionIcon="navigate"
                    />
                </View>

                {/* Service Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Service Details</Text>
                    <DetailItem
                        icon="car-sport"
                        label="Vehicle"
                        value={vehicleText}
                    />

                    <DetailItem
                        icon="calendar"
                        label="Schedule"
                        value={`${new Date(scheduled_date).toDateString()} at ${scheduled_time}`}
                    />
                </View>


                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Order Items</Text>

                    {
                        order_items.map((item, index) => (
                            <OrderItem
                                key={index}
                                icon="car-sport"
                                item={item}
                            />
                        ))
                    }
                </View>

            </ScrollView>

            {/* Bottom Action Button */}
            {action && (
                <View style={styles.footer}>
                    {updating ? (
                        <ActivityIndicator size="large" color={Colors.primary} />
                    ) : (
                        <TouchableOpacity
                            style={[styles.mainActionButton, { backgroundColor: action.color }]}
                            onPress={initiateStatusUpdate}
                            activeOpacity={0.9}
                        >
                            <Text style={styles.mainActionButtonText}>{action.label}</Text>
                            <Ionicons name="arrow-forward" size={24} color="#fff" />
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* Image Upload Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => {
                    if (!updating) {
                        setModalVisible(false);
                        setSelectedImages([]);
                        setPendingAction(null);
                    }
                }}
            >
                <View style={styles.centeredView}>
                    <View style={styles.modalView}>
                        <Text style={styles.modalText}>Upload {pendingAction?.imageLabel}</Text>
                        <Text style={styles.subText}>You can select multiple images</Text>

                        {selectedImages.length > 0 ? (
                            <FlatList
                                data={selectedImages}
                                renderItem={renderImageItem}
                                keyExtractor={(item, index) => index.toString()}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.imageList}
                            />
                        ) : (
                            <View style={styles.placeholderImage}>
                                <Ionicons name="images-outline" size={60} color={Colors.gray[300]} />
                                <Text style={styles.placeholderText}>No images selected</Text>
                            </View>
                        )}

                        <View style={styles.modalButtons}>
                            <TouchableOpacity style={styles.buttonOutline} onPress={takePhoto} disabled={updating}>
                                <Ionicons name="camera" size={20} color={Colors.primary} />
                                <Text style={styles.buttonOutlineText}>Camera</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.buttonOutline} onPress={pickImage} disabled={updating}>
                                <Ionicons name="images" size={20} color={Colors.primary} />
                                <Text style={styles.buttonOutlineText}>Gallery</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.actionButtons}>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonClose]}
                                onPress={() => {
                                    setModalVisible(false);
                                    setSelectedImages([]);
                                    setPendingAction(null);
                                }}
                                disabled={updating}
                            >
                                <Text style={styles.textStyle}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.buttonConfirm, (selectedImages.length === 0 || updating) && styles.buttonDisabled]}
                                onPress={confirmImageUpload}
                                disabled={selectedImages.length === 0 || updating}
                            >
                                {updating ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.textStyle}>Confirm ({selectedImages.length})</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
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
        paddingBottom: 100,
    },
    headerCard: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 24,
        alignItems: 'center',
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    statusBadge: {
        backgroundColor: Colors.tints.primaryLight,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginBottom: 8,
    },
    statusText: {
        color: Colors.primary,
        fontWeight: 'bold',
        fontSize: 12,
        textTransform: 'uppercase',
    },
    orderId: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text.primary,
        marginBottom: 4,
    },
    amount: {
        fontSize: 16,
        color: Colors.text.primary,
        fontWeight: '600',
        marginBottom: 4,
    },
    paymentMethod: {
        fontSize: 14,
        color: Colors.text.secondary,
    },
    section: {
        marginBottom: 24,
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text.primary,
        marginBottom: 16,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.gray[100],
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    contentContainer: {
        flex: 1,
    },
    label: {
        fontSize: 12,
        color: Colors.text.secondary,
        marginBottom: 2,
    },
    value: {
        fontSize: 14,
        color: Colors.text.primary,
        fontWeight: '500',
    },
    actionButton: {
        padding: 8,
        backgroundColor: Colors.tints.primaryLight,
        borderRadius: 20,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        backgroundColor: Colors.card,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    },
    mainActionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        gap: 12,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    mainActionButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    centeredView: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalView: {
        margin: 20,
        backgroundColor: "white",
        borderRadius: 20,
        padding: 24,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        width: '90%',
        maxHeight: '80%',
    },
    modalText: {
        marginBottom: 8,
        textAlign: "center",
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    subText: {
        fontSize: 14,
        color: Colors.text.secondary,
        marginBottom: 20,
    },
    imageList: {
        paddingVertical: 10,
        gap: 10,
    },
    imageWrapper: {
        position: 'relative',
        marginRight: 10,
    },
    previewImage: {
        width: 150,
        height: 150,
        borderRadius: 12,
        resizeMode: 'cover',
    },
    removeImageButton: {
        position: 'absolute',
        top: -10,
        right: -10,
        backgroundColor: 'white',
        borderRadius: 12,
    },
    placeholderImage: {
        width: 200,
        height: 150,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: Colors.gray[200],
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    placeholderText: {
        color: Colors.gray[400],
        marginTop: 8,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 24,
        marginTop: 10,
    },
    buttonOutline: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.primary,
        gap: 8,
    },
    buttonOutlineText: {
        color: Colors.primary,
        fontWeight: '600',
    },
    actionButtons: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
        justifyContent: 'flex-end',
    },
    button: {
        borderRadius: 10,
        padding: 12,
        elevation: 2,
        minWidth: 100,
        alignItems: 'center',
    },
    buttonClose: {
        backgroundColor: Colors.gray[200],
    },
    buttonConfirm: {
        backgroundColor: Colors.primary,
    },
    buttonDisabled: {
        backgroundColor: Colors.gray[300],
        opacity: 0.7,
    },
    textStyle: {
        color: "white",
        fontWeight: "bold",
        textAlign: "center"
    },
    evidenceList: {
        paddingVertical: 8,
        gap: 12,
    },
    evidenceImageWrapper: {
        marginRight: 12,
        borderRadius: 8,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    evidenceImage: {
        width: 120,
        height: 120,
        resizeMode: 'cover',
    },
});

export default OrderDetailsScreen;
