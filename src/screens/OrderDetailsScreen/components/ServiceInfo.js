import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../../styles/colors';
import DetailItem from './DetailItem';

const ServiceInfo = ({ vehicle, schedule }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>Service Details</Text>
        <DetailItem
            icon="car-sport"
            label="Vehicle"
            value={vehicle}
        />
        <DetailItem
            icon="calendar"
            label="Schedule"
            value={schedule}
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

export default ServiceInfo;
