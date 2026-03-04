import React from 'react';
import { View, Text, StyleSheet, Modal, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../styles/colors';

const ImageUploadModal = ({
    visible,
    onClose,
    onTakePhoto,
    onPickImage,
    onConfirm,
    onRemoveImage,
    selectedImages,
    updating,
    pendingAction
}) => {
    const renderImageItem = ({ item, index }) => (
        <View style={styles.imageWrapper}>
            <Image source={{ uri: item }} style={styles.previewImage} />
            <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => onRemoveImage(index)}
                disabled={updating}
            >
                <Ionicons name="close-circle" size={24} color={Colors.error} />
            </TouchableOpacity>
        </View>
    );

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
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
                            <Ionicons name="images-outline" size={60} color={Colors.gray[100]} />
                            <Text style={styles.placeholderText}>No images selected</Text>
                        </View>
                    )}

                    <View style={styles.modalButtons}>
                        <TouchableOpacity style={styles.buttonOutline} onPress={onTakePhoto} disabled={updating}>
                            <Ionicons name="camera" size={20} color={Colors.primary} />
                            <Text style={styles.buttonOutlineText}>Camera</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.buttonOutline} onPress={onPickImage} disabled={updating}>
                            <Ionicons name="images" size={20} color={Colors.primary} />
                            <Text style={styles.buttonOutlineText}>Gallery</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={[styles.button, styles.buttonClose]}
                            onPress={onClose}
                            disabled={updating}
                        >
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.button,
                                styles.buttonConfirm,
                                (selectedImages.length === 0 || updating) && styles.buttonDisabled
                            ]}
                            onPress={onConfirm}
                            disabled={selectedImages.length === 0 || updating}
                        >
                            {updating ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Text style={styles.confirmText}>Confirm ({selectedImages.length})</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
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
        borderColor: Colors.gray[100],
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    placeholderText: {
        color: Colors.text.light,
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
        backgroundColor: Colors.gray[100],
        opacity: 0.7,
    },
    cancelText: {
        color: Colors.text.primary,
        fontWeight: "bold",
    },
    confirmText: {
        color: "#fff",
        fontWeight: "bold",
    },
});

export default ImageUploadModal;
