import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../styles/colors';

const OrderItemRow = ({ icon, item }) => (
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

const styles = StyleSheet.create({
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
});

export default OrderItemRow;
