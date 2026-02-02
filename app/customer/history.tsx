import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Alert, TextInput, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';
const API_URL = CONFIG.API_URL;

interface Booking {
    _id: string;
    service: { name: string; images: string[] };
    provider: { name: string; phone: string } | null;
    date: string;
    timeSlot: string;
    status: string;
    pricing: { total: number };
    feedback?: { rating: number; comment: string };
}

export default function BookingHistory() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [feedbackModal, setFeedbackModal] = useState<{ open: boolean; bookingId: string | null }>({ open: false, bookingId: null });
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const router = useRouter();

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            console.log(`Fetching history from: ${API_URL}/bookings/active and history`);
            const token = await AsyncStorage.getItem('token');
            const [activeRes, historyRes] = await Promise.all([
                axios.get(`${API_URL}/bookings/active`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_URL}/bookings/history`, { headers: { Authorization: `Bearer ${token}` } })
            ]);
            console.log('History fetched successfully');
            // Pending in backend currently returns bookings for provider, we need to ensure customer sees theirs
            // Let's filter or assume customer route exists. Actually I added /history route in backend.
            setBookings([...activeRes.data, ...historyRes.data]);
        } catch (err: any) {
            console.error('Fetch History Error:', err);
            if (err.message) console.log('Error Message:', err.message);
            if (err.code) console.log('Error Code:', err.code);
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            }
        } finally {
            setLoading(false);
        }
    };

    const submitFeedback = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            await axios.patch(`${API_URL}/bookings/${feedbackModal.bookingId}/feedback`, {
                rating,
                comment
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            Alert.alert('Thank you!', 'Your feedback helps us improve and rewards your provider.');
            setFeedbackModal({ open: false, bookingId: null });
            fetchHistory();
        } catch (err: any) {
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            } else {
                Alert.alert('Error', 'Failed to submit feedback');
            }
        }
    };

    const renderBooking = ({ item }: { item: Booking }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{item.service?.name}</Text>
                    <Text style={styles.dateTime}>{item.date} | {item.timeSlot}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: item.status === 'completed' ? '#E8F5E9' : (item.status === 'cancelled' ? '#FFEBEE' : '#E3F2FD') }]}>
                    <Text style={[styles.statusText, { color: item.status === 'completed' ? '#2E7D32' : (item.status === 'cancelled' ? '#C62828' : '#1565C0') }]}>
                        {item.status.toUpperCase()}
                    </Text>
                </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
                <Ionicons name="person" size={16} color="#666" />
                <Text style={styles.detailText}>Provider: {item.provider?.name || 'Assigning soon...'}</Text>
            </View>
            <View style={styles.detailRow}>
                <Ionicons name="cash" size={16} color="#666" />
                <Text style={styles.detailText}>Amount: ₹{item.pricing?.total}</Text>
            </View>

            {item.status === 'completed' && !item.feedback && (
                <TouchableOpacity
                    style={styles.feedbackButton}
                    onPress={() => setFeedbackModal({ open: true, bookingId: item._id })}
                >
                    <Text style={styles.feedbackButtonText}>Rate this service</Text>
                </TouchableOpacity>
            )}

            {item.feedback && (
                <View style={styles.feedbackCard}>
                    <View style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map(s => (
                            <FontAwesome key={s} name={s <= item.feedback!.rating ? "star" : "star-o"} size={14} color="#FFD700" />
                        ))}
                    </View>
                    <Text style={styles.feedbackComment}>"{item.feedback.comment}"</Text>
                </View>
            )}
        </View>
    );

    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.replace('/customer' as any)}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Booking History</Text>
                <View style={{ width: 24 }} />
            </View>

            <FlatList
                data={bookings}
                renderItem={renderBooking}
                keyExtractor={item => item._id}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={<Text style={styles.emptyText}>No bookings found</Text>}
            />

            {/* Feedback Modal */}
            <Modal visible={feedbackModal.open} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Rate your experience</Text>

                        <View style={styles.starsSelectRow}>
                            {[1, 2, 3, 4, 5].map(s => (
                                <TouchableOpacity key={s} onPress={() => setRating(s)}>
                                    <FontAwesome name={s <= rating ? "star" : "star-o"} size={40} color="#FFD700" />
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TextInput
                            style={styles.commentInput}
                            placeholder="Tell us what you liked (optional)"
                            multiline
                            numberOfLines={4}
                            value={comment}
                            onChangeText={setComment}
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setFeedbackModal({ open: false, bookingId: null })}>
                                <Text style={styles.cancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.submitBtn} onPress={submitFeedback}>
                                <Text style={styles.submitText}>Submit</Text>
                            </TouchableOpacity>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.brandBeige,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 45,
        paddingBottom: 15,
        backgroundColor: Colors.light.brandBlue,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    listContent: {
        padding: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    serviceName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    serviceInfo: {
        flex: 1,
    },
    dateTime: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    divider: {
        height: 1,
        backgroundColor: '#eee',
        marginVertical: 12,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    detailText: {
        fontSize: 14,
        color: '#555',
        marginLeft: 8,
    },
    feedbackButton: {
        marginTop: 15,
        backgroundColor: Colors.light.brandBlue,
        padding: 12,
        borderRadius: 10,
        alignItems: 'center',
    },
    feedbackButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    feedbackCard: {
        marginTop: 15,
        backgroundColor: '#FFFDE7',
        padding: 12,
        borderRadius: 10,
    },
    starsRow: {
        flexDirection: 'row',
        gap: 4,
        marginBottom: 4,
    },
    feedbackComment: {
        fontSize: 13,
        fontStyle: 'italic',
        color: '#555',
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        color: '#999',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 30,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    starsSelectRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 25,
    },
    commentInput: {
        width: '100%',
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        padding: 15,
        fontSize: 16,
        textAlignVertical: 'top',
        marginBottom: 25,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 15,
    },
    cancelBtn: {
        flex: 1,
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ddd',
    },
    cancelText: {
        color: '#666',
        fontWeight: 'bold',
    },
    submitBtn: {
        flex: 1,
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: Colors.light.brandBlue,
    },
    submitText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});
