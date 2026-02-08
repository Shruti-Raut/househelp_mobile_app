import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';
const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;

interface Booking {
    _id: string;
    service: { name: string };
    customer: { name: string; phone: string };
    date: string;
    timeSlot: string;
    status: string;
    pricing: { total: number };
    address: string;
}

export default function ProviderHistory() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            console.log(`Fetching provider history from: ${API_URL}/bookings/history`);
            const token = await AsyncStorage.getItem('token');
            const res = await axios.get(`${API_URL}/bookings/history`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('Provider history fetched successfully');
            setBookings(res.data);
        } catch (err: any) {
            console.error('Fetch Provider History Error:', err);
            if (err.message) console.log('Error Message:', err.message);
            if (err.code) console.log('Error Code:', err.code);
            Alert.alert('Error', 'Failed to fetch history');
        } finally {
            setLoading(false);
        }
    };

    const renderBooking = ({ item }: { item: Booking }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.serviceText}>{item.service?.name}</Text>
                <View style={[styles.statusBadge, { backgroundColor: item.status === 'completed' ? '#E8F5E9' : '#FFEBEE' }]}>
                    <Text style={[styles.statusText, { color: item.status === 'completed' ? '#2E7D32' : '#C62828' }]}>
                        {item.status.toUpperCase()}
                    </Text>
                </View>
            </View>
            <Text style={styles.infoText}>👤 Customer: {item.customer?.name}</Text>
            <Text style={styles.infoText}>📅 Date: {item.date}</Text>
            <Text style={styles.infoText}>⏰ Slot: {item.timeSlot}</Text>
            <Text style={styles.amountText}>Amount Earned: ₹{item.pricing.total}</Text>
        </View>
    );

    if (loading) return <ActivityIndicator style={{ flex: 1 }} color={Colors.light.brandBlue} />;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.light.brandBlue} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Past Orders</Text>
                <View style={{ width: 24 }} />
            </View>

            <FlatList
                data={bookings}
                keyExtractor={(item) => item._id}
                renderItem={renderBooking}
                ListEmptyComponent={<Text style={styles.emptyText}>No past orders found.</Text>}
                contentContainerStyle={{ padding: 20 }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.brandBeige,
        paddingTop: 50,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    serviceText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    infoText: {
        fontSize: 14,
        color: '#666',
        marginBottom: 4,
    },
    amountText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
        marginTop: 8,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        color: '#999',
    }
});
