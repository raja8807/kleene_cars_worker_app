import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../../styles/colors';

const OrderHeader = ({ id, status, total_amount, payment_method }) => (
    <View style={styles.headerCard}>
        <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{status}</Text>
        </View>
        <Text style={styles.orderId}>Order #{id?.slice(0, 8).toUpperCase()}</Text>
        <Text style={styles.amount}>Total: ₹{total_amount || '0'}</Text>
        <Text style={styles.paymentMethod}>{payment_method || 'Cash'}</Text>
    </View>
);

const styles = StyleSheet.create({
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
});

export default OrderHeader;
