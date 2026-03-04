import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../styles/colors';

const CustomerRating = ({ ratingData }) => {
    if (!ratingData) return null;


    return (
        <View style={styles.section}>
            <View style={styles.ratingHeader}>
                <Text style={styles.sectionTitle}>Customer Rating</Text>
                <View style={styles.starsContainer}>
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                            key={star}
                            name={star <= ratingData.rating ? "star" : "star-outline"}
                            size={18}
                            color={star <= ratingData.rating ? Colors.warning : Colors.text.light}
                        />
                    ))}
                </View>
            </View>
            {ratingData.comment && (
                <Text style={styles.ratingComment}>"{ratingData.comment}"</Text>
            )}
        </View>
    );
};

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
        marginBottom: 0, // In rating header it takes its own space
    },
    ratingHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    starsContainer: {
        flexDirection: 'row',
        gap: 2,
    },
    ratingComment: {
        fontSize: 14,
        fontStyle: 'italic',
        color: Colors.text.secondary,
        lineHeight: 20,
        backgroundColor: Colors.background,
        padding: 12,
        borderRadius: 8,
    },
});

export default CustomerRating;
