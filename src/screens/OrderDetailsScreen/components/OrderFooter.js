import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../styles/colors';

const OrderFooter = ({
    action,
    status,
    updating,
    onNotifyReached,
    onMainAction
}) => {
    const isAssignedOrReached =
        status === 'Worker Assigned' ||
        status === 'Assigned' ||
        status === 'Worker Reached Location' ||
        status === 'Reached Location';

    if (!action && !isAssignedOrReached) return null;

    return (
        <View style={styles.footer}>
            {updating ? (
                <ActivityIndicator size="large" color={Colors.primary} />
            ) : (
                <View style={styles.footerButtons}>
                    {/* Persistent Notify Reached Button */}
                    {isAssignedOrReached && (
                        <TouchableOpacity
                            style={[styles.secondaryActionButton, action && { flex: 0.5 }]}
                            onPress={onNotifyReached}
                            activeOpacity={0.8}
                            disabled={updating}
                        >
                            {updating ? (
                                <ActivityIndicator size="small" color={Colors.primary} />
                            ) : (
                                <>
                                    <Ionicons name="notifications" size={20} color={Colors.primary} />
                                    <Text style={styles.secondaryActionButtonText}>Notify Reached</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    )}

                    {/* Main Progress Action Button */}
                    {action && (
                        <TouchableOpacity
                            style={[
                                styles.mainActionButton,
                                { backgroundColor: action.color },
                                isAssignedOrReached && { flex: 1 }
                            ]}
                            onPress={onMainAction}
                            activeOpacity={0.9}
                            disabled={updating}
                        >
                            <Text style={styles.mainActionButtonText}>{action.label}</Text>
                            <Ionicons name="arrow-forward" size={20} color="#fff" />
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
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
    footerButtons: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
    },
    mainActionButton: {
        flex: 1,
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
        fontSize: 16,
        fontWeight: 'bold',
    },
    secondaryActionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        gap: 8,
        borderWidth: 2,
        borderColor: Colors.primary,
        backgroundColor: '#fff',
    },
    secondaryActionButtonText: {
        color: Colors.primary,
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default OrderFooter;
