import React from 'react';
import { View, Text, StyleSheet, FlatList, Image } from 'react-native';
import { Colors } from '../../../styles/colors';

const EvidenceSection = ({ title, images }) => {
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

export default EvidenceSection;
