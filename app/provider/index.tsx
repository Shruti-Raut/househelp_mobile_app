import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, ScrollView, Platform, Linking, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';
import { scheduleBookingAlarms } from '@/services/alarmService';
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
    const [refreshing, setRefreshing] = useState(false);
    const router = useRouter();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async (isRefreshing = false) => {
        if (!isRefreshing) setLoading(true);
        else setRefreshing(true);
        try {
            console.log(`Fetching provider data from: ${API_URL}/auth/me and bookings/active`);
            const token = await AsyncStorage.getItem('token');
            const [uRes, bRes] = await Promise.all([
                axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_URL}/bookings/active`, { headers: { Authorization: `Bearer ${token}` } })
            ]);
            console.log('Provider data fetched successfully');
            setUser(uRes.data);
            const sortedBookings = [...bRes.data];
            sortedBookings.sort((a, b) => {
                const dateA = new Date(`${a.date} ${a.timeSlot.split('-')[0]}`);
                const dateB = new Date(`${b.date} ${b.timeSlot.split('-')[0]}`);
                return dateB.getTime() - dateA.getTime();
            });
            setBookings(sortedBookings);

            // Schedule alarms for all active bookings
            sortedBookings.forEach(b => {
                scheduleBookingAlarms(b as any).catch(e => console.error('Alarm schedule failed:', e));
            });
        } catch (err: any) {
            console.error('Fetch Provider Data Error:', err);
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleStart = async (id: string) => {
        try {
            console.log(`Attempting to start service: ${id}`);
            const token = await AsyncStorage.getItem('token');
            const url = `${API_URL}/bookings/${id}/start`;
            console.log(`PATCH Request to: ${url}`);
            
            const res = await axios.patch(url, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            console.log('Start service response:', res.data);
            Alert.alert('Service Started', 'You can now begin the service. The customer has been notified.');
            fetchData();
        } catch (err: any) {
            console.error('Start Service Error:', err);
            if (err.response) {
                console.error('Error Response Data:', err.response.data);
                console.error('Error Response Status:', err.response.status);
            }
            Alert.alert('Error', `Failed to start service: ${err.response?.data?.message || err.message}`);
        }
    };

    const handleStop = async (id: string) => {
        try {
            console.log(`Attempting to stop service: ${id}`);
            const token = await AsyncStorage.getItem('token');
            const url = `${API_URL}/bookings/${id}/stop`;
            console.log(`PATCH Request to: ${url}`);

            const res = await axios.patch(url, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });

            console.log('Stop service response:', res.data);
            Alert.alert('Service Completed', 'The service has been stopped and marked as completed.');
            fetchData();
        } catch (err: any) {
            console.error('Stop Service Error:', err);
            if (err.response) {
                console.error('Error Response Data:', err.response.data);
                console.error('Error Response Status:', err.response.status);
            }
            Alert.alert('Error', `Failed to stop service: ${err.response?.data?.message || err.message}`);
        }
    };

    const handleComplete = async (id: string) => {
        handleStop(id); // Redirect to handleStop for consistency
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
                    <TouchableOpacity style={styles.button} onPress={() => fetchData()}>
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
                data={bookings.filter(b => b.status === 'confirmed' || b.status === 'in progress')}
                keyExtractor={(item: Booking) => item._id}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={() => fetchData(true)} />
                }
                renderItem={({ item }: { item: Booking }) => {
                    const isInProgress = item.status === 'in progress';
                    return (
                        <View style={styles.card}>
                            <View style={styles.cardHeader}>
                                <Text style={styles.serviceText}>{item.service?.name}</Text>
                                <Text style={[styles.statusBadge, isInProgress && { backgroundColor: '#e6f7ff', color: '#1890ff' }]}>
                                    {item.status.toUpperCase()}
                                </Text>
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

                            {isInProgress && (
                                <View style={styles.timerContainer}>
                                    <MaterialCommunityIcons name="timer-outline" size={20} color={Colors.light.brandBlue} />
                                    <Text style={styles.timerText}>Service in progress...</Text>
                                </View>
                            )}

                            {!isInProgress ? (() => {
                                const startTimeStr = item.timeSlot.split('-')[0].trim();
                                const scheduledDate = new Date(`${item.date} ${startTimeStr}`);
                                const now = new Date();
                                const diffInMinutes = (scheduledDate.getTime() - now.getTime()) / (1000 * 60);
                                const isTooEarly = diffInMinutes > 20;

                                return (
                                    <View>
                                        <TouchableOpacity
                                            style={[styles.button, { marginTop: 15 }, isTooEarly && { backgroundColor: '#ccc' }]}
                                            onPress={() => isTooEarly ? Alert.alert('Too Early', `You can only start this service 20 minutes before the scheduled time (${startTimeStr}).`) : handleStart(item._id)}
                                            disabled={isTooEarly}
                                        >
                                            <Text style={styles.buttonText}>
                                                {isTooEarly ? `Start Service (Locked)` : 'Start Service'}
                                            </Text>
                                        </TouchableOpacity>
                                        {isTooEarly && (
                                            <Text style={[styles.infoText, { fontSize: 12, color: '#d93025', textAlign: 'center', marginTop: 5 }]}>
                                                Starts in {Math.floor(diffInMinutes)} mins
                                            </Text>
                                        )}
                                    </View>
                                );
                            })() : (
                                <TouchableOpacity
                                    style={[styles.button, { marginTop: 15, backgroundColor: '#d93025' }]}
                                    onPress={() => handleStop(item._id)}
                                >
                                    <Text style={styles.buttonText}>Stop Service</Text>
                                </TouchableOpacity>
                            )}

                        </View>
                    );
                }}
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
    timerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#e6f7ff',
        padding: 10,
        borderRadius: 8,
        marginTop: 10,
    },
    timerText: {
        marginLeft: 8,
        color: '#0050b3',
        fontWeight: 'bold',
    },
});
