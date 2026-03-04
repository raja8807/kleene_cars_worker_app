import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../../styles/colors';
import DetailItem from './DetailItem';

const CustomerInfo = ({ name, phone, onCall }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>Customer Details</Text>
        <DetailItem
            icon="person"
            label="Name"
            value={name || 'Guest Customer'}
        />
        <DetailItem
            icon="call"
            label="Phone"
            value={phone || 'N/A'}
            action={phone ? onCall : null}
            actionIcon="call"
        />
    </View>
);

const styles = StyleSheet.create({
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
});

export default CustomerInfo;
