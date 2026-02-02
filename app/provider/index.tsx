import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, ScrollView, Platform, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';
const API_URL = CONFIG.API_URL;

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

interface User {
    name: string;
    isVerified: boolean;
    earnings: number;
    points: number;
    gifts: string[];
}

export default function ProviderHome() {
    const [user, setUser] = useState<User | null>(null);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            console.log(`Fetching provider data from: ${API_URL}/auth/me and bookings/active`);
            const token = await AsyncStorage.getItem('token');
            const [uRes, bRes] = await Promise.all([
                axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_URL}/bookings/active`, { headers: { Authorization: `Bearer ${token}` } })
            ]);
            console.log('Provider data fetched successfully');
            setUser(uRes.data);
            setBookings(bRes.data);
        } catch (err: any) {
            console.error('Fetch Provider Data Error:', err);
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

    const handleComplete = async (id: string) => {
        try {
            const token = await AsyncStorage.getItem('token');
            await axios.patch(`${API_URL}/bookings/${id}/complete`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            Alert.alert('Success', 'Booking marked as completed! You have earned points.');
            fetchData();
        } catch (err: any) {
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            } else {
                Alert.alert('Error', 'Failed to complete booking');
            }
        }
    };

    const openMap = (address: string) => {
        const url = Platform.select({
            ios: `maps:0,0?q=${address}`,
            android: `geo:0,0?q=${address}`,
        }) || `https://www.google.com/maps/search/?api=1&query=${address}`;
        Linking.openURL(url);
    };

    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

    if (user && !user.isVerified) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Verification Pending</Text>
                    <TouchableOpacity onPress={() => router.replace('/')}>
                        <Text style={styles.logoutText}>Logout</Text>
                    </TouchableOpacity>
                </View>
                <View style={styles.centerCard}>
                    <Text style={styles.verificationTitle}>Awaiting Approval</Text>
                    <Text style={styles.verificationText}>
                        Hi {user.name}, your account is currently being reviewed by our admin.
                        Please check back later once your Aadhar verification is complete.
                    </Text>
                    <TouchableOpacity style={styles.button} onPress={fetchData}>
                        <Text style={styles.buttonText}>Refresh Status</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.welcomeText}>Welcome,</Text>
                    <Text style={styles.headerTitle}>{user?.name}</Text>
                </View>
                <TouchableOpacity onPress={() => router.push('/provider/settings')}>
                    <Ionicons name="person-circle" size={40} color={Colors.light.brandBlue} />
                </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
                <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Total Earnings</Text>
                    <Text style={styles.statValue}>₹{user?.earnings || 0}</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: '#FFFDE7' }]}>
                    <Text style={styles.statLabel}>Rewards Points</Text>
                    <View style={styles.inlineRow}>
                        <Ionicons name="star" size={16} color="#FFD700" />
                        <Text style={[styles.statValue, { marginLeft: 5 }]}>{user?.points || 0}</Text>
                    </View>
                </View>
            </View>

            {user?.gifts && user.gifts.length > 0 && (
                <View style={styles.giftBanner}>
                    <MaterialCommunityIcons name="gift" size={20} color="#fff" />
                    <Text style={styles.giftText}>New Gift Unlocked! Check settings.</Text>
                </View>
            )}

            <Text style={styles.subtitle}>Active Bookings</Text>

            <FlatList
                data={bookings.filter(b => b.status === 'confirmed')}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <Text style={styles.serviceText}>{item.service?.name}</Text>
                            <Text style={styles.statusBadge}>CONFIRMED</Text>
                        </View>

                        <Text style={styles.infoText}>👤 Customer: {item.customer?.name}</Text>
                        <Text style={styles.infoText}>📞 Phone: {item.customer?.phone}</Text>
                        <View style={styles.addressRow}>
                            <Text style={[styles.infoText, { flex: 1 }]}>📍 Address: {item.address}</Text>
                            <TouchableOpacity style={styles.mapLink} onPress={() => openMap(item.address)}>
                                <Ionicons name="map" size={20} color={Colors.light.brandBlue} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.infoText}>📅 Date: {item.date}</Text>
                        <Text style={styles.infoText}>⏰ Slot: {item.timeSlot}</Text>
                        <Text style={[styles.infoText, { fontWeight: 'bold', marginTop: 5 }]}>
                            💰 Amount: ₹{item.pricing.total}
                        </Text>

                        <TouchableOpacity
                            style={[styles.button, { marginTop: 15 }]}
                            onPress={() => handleComplete(item._id)}
                        >
                            <Text style={styles.buttonText}>Complete Service</Text>
                        </TouchableOpacity>
                    </View>
                )}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>No active bookings assigned to you.</Text>
                }
                contentContainerStyle={{ paddingBottom: 20 }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.brandBeige,
        padding: 20,
        paddingTop: 50,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
    },
    welcomeText: {
        fontSize: 14,
        color: '#666',
    },
    inlineRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    giftBanner: {
        backgroundColor: Colors.light.brandBlue,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 10,
        marginBottom: 20,
    },
    giftText: {
        color: '#fff',
        fontWeight: 'bold',
        marginLeft: 10,
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    mapLink: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
    },
    mapLinkText: {
        fontSize: 12,
        color: Colors.light.brandBlue,
        fontWeight: 'bold',
    },
    logoutText: {
        color: '#d93025',
        fontWeight: 'bold',
    },
    subtitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#5f6368',
        marginBottom: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f3f4',
        paddingBottom: 8,
    },
    serviceText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
    },
    statusBadge: {
        backgroundColor: '#fff7e6',
        color: '#ffa940',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        fontSize: 12,
        fontWeight: 'bold',
    },
    infoText: {
        fontSize: 15,
        color: '#3c4043',
        marginBottom: 4,
    },
    centerCard: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    verificationTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
        marginBottom: 10,
    },
    verificationText: {
        textAlign: 'center',
        color: '#666',
        fontSize: 16,
        marginBottom: 20,
        lineHeight: 22,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 25,
    },
    statCard: {
        flex: 1,
        backgroundColor: '#f1f8e9',
        padding: 15,
        borderRadius: 12,
        marginHorizontal: 5,
        alignItems: 'center',
        elevation: 1,
    },
    statLabel: {
        fontSize: 14,
        color: '#666',
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
    },
    button: {
        backgroundColor: Colors.light.brandBlue,
        padding: 15,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
    },
    buttonText: {
        color: Colors.light.brandBeige,
        fontWeight: 'bold',
        fontSize: 16,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 40,
        color: '#70757a',
        fontSize: 16,
    },
});
