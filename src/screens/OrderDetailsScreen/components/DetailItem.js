import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../styles/colors';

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
    actionButton: {
        padding: 8,
        backgroundColor: Colors.tints.primaryLight,
        borderRadius: 20,
    },
});

export default DetailItem;
