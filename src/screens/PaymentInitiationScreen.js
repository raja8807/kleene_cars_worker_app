import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    TextInput,
    FlatList,
    Image,
    Alert,
    ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../styles/colors';
import { calculateOrderPrice } from '../utils/priceHelpers';
import { useAuth } from '../context/AuthContext';


import QRCode from 'react-native-qrcode-svg';

const PAYMENT_TYPES = ['Additional Charge', 'Labor', 'Travel', 'Parts', 'Others'];

const PaymentInitiationScreen = ({ route, navigation }) => {
    const { order } = route.params;

    const { userData } = useAuth();

    const [additionalPayments, setAdditionalPayments] = useState([]);
    const [modifiedPrices, setModifiedPrices] = useState({});
    const [modalVisible, setModalVisible] = useState(false);
    const [editItemModalVisible, setEditItemModalVisible] = useState(false);
    const [qrVisible, setQrVisible] = useState(false);
    const [upiUri, setUpiUri] = useState('');
    const [loading, setLoading] = useState(false);
    const [newPayment, setNewPayment] = useState({
        name: '',
        type: 'Additional Charge',
        quantity: '1',
        amount: ''
    });
    const [editingItem, setEditingItem] = useState({ index: null, name: '', price: '' });

    const { resourceCharges } = calculateOrderPrice(order);

    const calculateTotal = () => {
        // Use the centralized calculation for the base order price (includes resource charges)
        const { totalAmount: baseTotal } = calculateOrderPrice(order);

        // Calculate total for additional payments added on this screen
        const additionalTotal = additionalPayments.reduce((sum, item) => {
            return sum + (parseFloat(item.amount || 0) * parseInt(item.quantity || 1));
        }, 0);

        return baseTotal + additionalTotal;
    };


    const handleAddPayment = () => {
        if (!newPayment.name || !newPayment.amount) {
            Alert.alert('Error', 'Please fill in Name and Amount');
            return;
        }

        setAdditionalPayments(prev => [...prev, { ...newPayment, id: Date.now().toString() }]);
        setNewPayment({ name: '', type: 'Additional Charge', quantity: '1', amount: '' });
        setModalVisible(false);
    };

    const handleEditOrderPrice = () => {
        if (editingItem.index === null || editingItem.price === '') {
            return;
        }
        setModifiedPrices(prev => ({
            ...prev,
            [editingItem.index]: editingItem.price
        }));
        setEditItemModalVisible(false);
    };

    const removePayment = (id) => {
        setAdditionalPayments(prev => prev.filter(item => item.id !== id));
    };

    const handleGenerateQR = async () => {
        try {
            setLoading(true);

            // Prepare items for the backend
            const orderItems = (order.order_items || []).map((item, index) => {
                const currentPrice = modifiedPrices[index] !== undefined ? modifiedPrices[index] : (item.price || item.amount || 0);
                return {
                    type: 'Service',
                    service_id: item.item_id,
                    name: item.name,
                    price: currentPrice,
                    quantity: item.quantity || 1
                };
            });

            const additionalItems = additionalPayments.map(item => ({
                type: item.type,
                name: item.name,
                price: item.amount,
                quantity: item.quantity
            }));

            // Extract resource charges (Water/Electricity) as line items
            const { resourceCharges } = calculateOrderPrice(order);
            const extraItems = [];
            if (resourceCharges > 0) {
                extraItems.push({
                    type: 'Other',
                    name: 'Resource Charges (Water/Electricity)',
                    price: resourceCharges,
                    quantity: 1
                });
            }

            const allItems = [...orderItems, ...additionalItems, ...extraItems];

            const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/payments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    order_id: order.id,
                    worker_id: userData.id,
                    user_id: order.user_id,
                    items: allItems
                })
            });

            const result = await response.json();

            if (response.ok) {
                setUpiUri(result.upiUri);
                setQrVisible(true);
            } else {
                Alert.alert('Error', result.error || 'Failed to initiate payment');
            }
        } catch (error) {
            console.error('Payment Error:', error);
            Alert.alert('Error', 'An unexpected error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const renderPaymentItem = ({ item }) => (
        <View style={styles.paymentItem}>
            <View style={styles.paymentInfo}>
                <Text style={styles.paymentName}>{item.name}</Text>
                <Text style={styles.paymentType}>{item.type} • x{item.quantity}</Text>
            </View>
            <View style={styles.paymentAmountContainer}>
                <Text style={styles.paymentAmount}>₹{parseFloat(item.amount) * parseInt(item.quantity)}</Text>
                <TouchableOpacity onPress={() => removePayment(item.id)} style={styles.removeButton}>
                    <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Initiate Payment</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Order Summary */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Order Items</Text>
                    {order.order_items?.map((item, index) => {
                        const currentPrice = modifiedPrices[index] !== undefined ? modifiedPrices[index] : (item.price || item.amount || 0);
                        const isModified = modifiedPrices[index] !== undefined;

                        return (
                            <TouchableOpacity
                                key={index}
                                style={styles.orderItem}
                                onPress={() => {
                                    setEditingItem({ index, name: item.name, price: currentPrice.toString() });
                                    setEditItemModalVisible(true);
                                }}
                            >
                                <View style={styles.orderItemInfo}>
                                    <Text style={styles.itemName}>{item.name}</Text>
                                    {isModified && <Text style={styles.modifiedBadge}>Modified</Text>}
                                </View>
                                <View style={styles.itemPriceRow}>
                                    <Text style={[styles.itemPrice, isModified && styles.modifiedPrice]}>₹{currentPrice}</Text>
                                    <Ionicons name="create-outline" size={16} color={Colors.text.light} />
                                </View>
                            </TouchableOpacity>
                        );
                    })}

                    {resourceCharges > 0 && (
                        <View style={styles.orderItem}>
                            <View style={styles.orderItemInfo}>
                                <Text style={styles.itemName}>Resource Charges (Water/Electricity)</Text>
                            </View>
                            <View style={styles.itemPriceRow}>
                                <Text style={styles.itemPrice}>₹{resourceCharges}</Text>
                            </View>
                        </View>
                    )}
                </View>

                {/* Additional Payments Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Additional Payments</Text>
                        <TouchableOpacity
                            style={styles.addButton}
                            onPress={() => setModalVisible(true)}
                        >
                            <Ionicons name="add" size={20} color="#fff" />
                            <Text style={styles.addButtonText}>Add</Text>
                        </TouchableOpacity>
                    </View>

                    {additionalPayments.length > 0 ? (
                        <FlatList
                            data={additionalPayments}
                            renderItem={renderPaymentItem}
                            keyExtractor={item => item.id}
                            scrollEnabled={false}
                        />
                    ) : (
                        <Text style={styles.emptyText}>No additional payments added</Text>
                    )}
                </View>

                {/* Total Summary Card */}
                <View style={styles.totalCard}>
                    <Text style={styles.totalLabel}>Grand Total</Text>
                    <Text style={styles.totalValue}>₹{calculateTotal()}</Text>
                </View>

                <TouchableOpacity
                    style={[styles.generateButton, loading && { opacity: 0.7 }]}
                    onPress={handleGenerateQR}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" size="small" />
                    ) : (
                        <Ionicons name="qr-code-outline" size={24} color="#fff" />
                    )}
                    <Text style={styles.generateButtonText}>
                        {loading ? 'Processing...' : 'Generate QR'}
                    </Text>
                </TouchableOpacity>
            </ScrollView>

            {/* Edit Item Price Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={editItemModalVisible}
                onRequestClose={() => setEditItemModalVisible(false)}
            >
                <View style={styles.centeredView}>
                    <View style={styles.modalView}>
                        <Text style={styles.modalTitle}>Edit Item Price</Text>
                        <Text style={styles.inputLabel}>{editingItem.name}</Text>

                        <TextInput
                            style={styles.input}
                            keyboardType="numeric"
                            placeholder="Price"
                            value={editingItem.price}
                            onChangeText={(text) => setEditingItem({ ...editingItem, price: text })}
                            autoFocus
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton]}
                                onPress={() => setEditItemModalVisible(false)}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.confirmButton]}
                                onPress={handleEditOrderPrice}
                            >
                                <Text style={styles.confirmButtonText}>Update Price</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Add Payment Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.centeredView}>
                    <View style={styles.modalView}>
                        <Text style={styles.modalTitle}>Add Additional Payment</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Name (e.g. Extra Cleaning)"
                            value={newPayment.name}
                            onChangeText={(text) => setNewPayment({ ...newPayment, name: text })}
                        />

                        <View style={styles.pickerContainer}>
                            <Text style={styles.inputLabel}>Type</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeSelector}>
                                {PAYMENT_TYPES.map(type => (
                                    <TouchableOpacity
                                        key={type}
                                        style={[
                                            styles.typeBadge,
                                            newPayment.type === type && styles.typeBadgeSelected
                                        ]}
                                        onPress={() => setNewPayment({ ...newPayment, type: type })}
                                    >
                                        <Text style={[
                                            styles.typeBadgeText,
                                            newPayment.type === type && styles.typeBadgeTextSelected
                                        ]}>{type}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        <View style={styles.row}>
                            <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={styles.inputLabel}>Quantity</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="numeric"
                                    value={newPayment.quantity}
                                    onChangeText={(text) => setNewPayment({ ...newPayment, quantity: text })}
                                />
                            </View>
                            <View style={{ flex: 2 }}>
                                <Text style={styles.inputLabel}>Amount (₹)</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="numeric"
                                    placeholder="0"
                                    value={newPayment.amount}
                                    onChangeText={(text) => setNewPayment({ ...newPayment, amount: text })}
                                />
                            </View>
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.confirmButton]}
                                onPress={handleAddPayment}
                            >
                                <Text style={styles.confirmButtonText}>Add Payment</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* QR Modal */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={qrVisible}
                onRequestClose={() => setQrVisible(false)}
            >
                <View style={styles.centeredView}>
                    <View style={styles.qrModalView}>
                        <Text style={styles.qrTitle}>Payment QR Code</Text>
                        <Text style={styles.qrAmount}>Total: ₹{calculateTotal()}</Text>

                        <View style={styles.qrContainer}>
                            {upiUri ? (
                                <QRCode
                                    value={upiUri}
                                    size={200}
                                    color={Colors.text.primary}
                                    backgroundColor="white"
                                />
                            ) : (
                                <ActivityIndicator size="large" color={Colors.primary} />
                            )}
                        </View>

                        <Text style={styles.qrNote}>Show this QR code to the customer to receive payment.</Text>

                        <TouchableOpacity
                            style={styles.closeQrButton}
                            onPress={() => setQrVisible(false)}
                        >
                            <Text style={styles.closeQrText}>Close</Text>
                        </TouchableOpacity>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: Colors.card,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    scrollContent: {
        padding: 16,
    },
    section: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text.primary,
        marginBottom: 12,
    },
    orderItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
    },
    orderItemInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    itemName: {
        fontSize: 14,
        color: Colors.text.primary,
        fontWeight: '500',
    },
    modifiedBadge: {
        fontSize: 10,
        backgroundColor: Colors.tints.secondaryLight,
        color: Colors.warning,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    itemPriceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    itemPrice: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text.primary,
    },
    modifiedPrice: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 12,
    },
    orderTotalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    orderTotalLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text.secondary,
    },
    orderTotalValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.text.primary,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 4,
    },
    addButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 12,
    },
    emptyText: {
        color: Colors.text.secondary,
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 10,
    },
    paymentItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
    },
    paymentInfo: {
        flex: 1,
    },
    paymentName: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text.primary,
    },
    paymentType: {
        fontSize: 12,
        color: Colors.text.secondary,
    },
    paymentAmountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    paymentAmount: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    removeButton: {
        padding: 4,
    },
    totalCard: {
        backgroundColor: Colors.primary,
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        marginBottom: 24,
    },
    totalLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        marginBottom: 4,
    },
    totalValue: {
        color: '#fff',
        fontSize: 28,
        fontWeight: 'bold',
    },
    generateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.secondary,
        paddingVertical: 16,
        borderRadius: 12,
        gap: 12,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    generateButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalView: {
        width: '90%',
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.text.primary,
        marginBottom: 20,
        textAlign: 'center',
    },
    input: {
        backgroundColor: Colors.gray[100],
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: Colors.text.primary,
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text.secondary,
        marginBottom: 8,
    },
    pickerContainer: {
        marginBottom: 16,
    },
    typeSelector: {
        flexDirection: 'row',
    },
    typeBadge: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: Colors.gray[100],
        marginRight: 8,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    typeBadgeSelected: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    typeBadgeText: {
        fontSize: 12,
        color: Colors.text.primary,
    },
    typeBadgeTextSelected: {
        color: '#fff',
        fontWeight: 'bold',
    },
    row: {
        flexDirection: 'row',
        marginBottom: 24,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: Colors.gray[200],
    },
    confirmButton: {
        backgroundColor: Colors.primary,
    },
    cancelButtonText: {
        color: Colors.text.primary,
        fontWeight: 'bold',
    },
    confirmButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    qrModalView: {
        width: '85%',
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 30,
        alignItems: 'center',
        elevation: 10,
    },
    qrTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.text.primary,
        marginBottom: 8,
    },
    qrAmount: {
        fontSize: 28,
        fontWeight: 'bold',
        color: Colors.primary,
        marginBottom: 24,
    },
    qrContainer: {
        padding: 20,
        backgroundColor: 'white',
        borderRadius: 20,
        alignItems: 'center',
        marginBottom: 24,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    qrNote: {
        textAlign: 'center',
        color: Colors.text.secondary,
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 30,
    },
    closeQrButton: {
        paddingVertical: 12,
        paddingHorizontal: 40,
        backgroundColor: Colors.gray[800],
        borderRadius: 30,
    },
    closeQrText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    }
});

export default PaymentInitiationScreen;
