import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, ActivityIndicator, Alert, TextInput, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Animated, { FadeInUp, FadeInDown, FadeIn, BounceIn } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';
import { scheduleBookingAlarms } from '@/services/alarmService';

const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;
const { width } = Dimensions.get('window');

const getImageUrl = (path: string) => {
    if (!path) return '';
    
    // Support Google Drive links by converting them to direct view links
    if (path.includes('drive.google.com')) {
        const match = path.match(/\/d\/(.+?)\//);
        if (match && match[1]) {
            return `https://drive.google.com/uc?export=view&id=${match[1]}`;
        }
    }

    if (path.startsWith('http')) return path;
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_URL}${normalizedPath}`;
};

interface Task {
    name: string;
    duration: string;
}

interface Service {
    _id: string;
    name: string;
    images: string[];
    pricing: { startTime: string; endTime: string; price: number }[];
    tasks: Task[];
    exclusions: string[];
    baseDuration: number;
}

export default function ServiceDetails() {
    const { id } = useLocalSearchParams();
    const [service, setService] = useState<Service | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [availableSlots, setAvailableSlots] = useState<{ timeSlot: string; price: number; isAvailable: boolean }[]>([]);
    const [fetchingAvailability, setFetchingAvailability] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
    const [address, setAddress] = useState('');
    const getISTDate = (offset = 0) => {
        const d = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000;
        const targetDate = new Date(d.getTime() + istOffset + (offset * 24 * 60 * 60 * 1000));
        return targetDate.toISOString().split('T')[0];
    };

    const formatDate = (offset: number) => {
        const d = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000;
        const targetDate = new Date(d.getTime() + istOffset + (offset * 24 * 60 * 60 * 1000));
        if (offset === 0) return 'Today';
        if (offset === 1) return 'Tomorrow';
        return targetDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    };

    const [date, setDate] = useState(getISTDate());
    const [dateOffset, setDateOffset] = useState(0);
    const router = useRouter();

    useEffect(() => {
        fetchService();
        loadStoredInfo();
    }, [id]);

    useEffect(() => {
        if (service && date) {
            fetchAvailability();
        }
    }, [service, date]);

    const fetchAvailability = async () => {
        let latitude, longitude;
        try {
            const locStr = await AsyncStorage.getItem('location');
            if (locStr) {
                const loc = JSON.parse(locStr);
                latitude = loc.latitude;
                longitude = loc.longitude;
            } else {
                // Fallback to separate keys if available
                const lat = await AsyncStorage.getItem('lastLat');
                const lng = await AsyncStorage.getItem('lastLng');
                if (lat && lng) {
                    latitude = parseFloat(lat);
                    longitude = parseFloat(lng);
                }
            }
        } catch (e) {
            console.error('Location parse error:', e);
        }

        if (!latitude || !longitude) {
            console.warn('Blocking Availability: Missing coords');
            return;
        }

        setFetchingAvailability(true);
        console.log(`Fetching availability for ${service?.name} at ${latitude}, ${longitude}`);
        try {
            const res = await axios.get(`${API_URL}/services/${id}/availability`, {
                params: { date, lat: latitude, lng: longitude }
            });
            console.log(`Found ${res.data.availability?.length} slots`);
            setAvailableSlots(res.data.availability || []);
            // Auto-select first available slot if nothing selected
            if (res.data.availability && res.data.availability.length > 0 && !selectedSlot) {
                const firstAvailable = res.data.availability.find((s: any) => s.isAvailable);
                if (firstAvailable) setSelectedSlot(firstAvailable.timeSlot);
            }
        } catch (err: any) {
            console.error('Fetch Availability Error:', err);
            Alert.alert('Error', 'Unable to fetch availability. Please check your connection.');
        } finally {
            setFetchingAvailability(false);
        }
    };

    const loadStoredInfo = async () => {
        const addr = await AsyncStorage.getItem('address');
        if (addr) setAddress(addr);
    };

    const fetchService = async (isRefreshing = false) => {
        if (!isRefreshing) setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/services`);
            const found = res.data.find((s: any) => s._id === id);
            setService(found);
            // Default slot selection is now handled by fetchAvailability
        } catch (err) {
            console.error(err);
        } finally {
            if (!isRefreshing) setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                fetchService(true),
                fetchAvailability()
            ]);
        } finally {
            setRefreshing(false);
        }
    };

    const handleBooking = async () => {
        if (!selectedSlot || !address) {
            Alert.alert('Required', 'Please enter address and select a time slot');
            return;
        }

        setBookingLoading(true);
        try {
            const token = await AsyncStorage.getItem('token');
            const city = await AsyncStorage.getItem('city');
            const locStr = await AsyncStorage.getItem('location');
            const location = locStr ? JSON.parse(locStr) : undefined;

            const response = await axios.post(`${API_URL}/bookings`, {
                serviceId: id,
                address,
                city: city || 'Your City',
                date,
                timeSlot: selectedSlot,
                location
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Schedule alarm for the new booking
            if (response.data.booking) {
                scheduleBookingAlarms(response.data.booking as any).catch(e => console.error('Alarm schedule failed:', e));
            }

            Alert.alert('Success', 'Booking confirmed!');
            router.push('/customer/history');
        } catch (err: any) {
            console.error(err);
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            } else {
                Alert.alert('Error', err.response?.data?.message || 'Failed to create booking');
            }
        } finally {
            setBookingLoading(false);
        }
    };

    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
    if (!service) return <Text>Service not found</Text>;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.light.brandBeige} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.replace('/customer' as any)}>
                    <Ionicons name="close" size={24} color={Colors.light.brandBeige} />
                </TouchableOpacity>
            </View>

            <ScrollView 
                contentContainerStyle={styles.scrollContent} 
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                }
            >
                <Animated.Text entering={FadeInDown} style={styles.mainTitle}>One help who can do it all</Animated.Text>

                {/* Sub-services Grid (Mocking from images) */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.subGrid}>
                    {service.images.slice(0, 6).map((img, idx) => (
                        <View key={idx} style={styles.subItem}>
                            <Image 
                                source={{ uri: getImageUrl(img) }} 
                                style={styles.subImage} 
                            />
                            <Text style={styles.subName}>{service.name.split(' ')[0]} Part {idx + 1}</Text>
                        </View>
                    ))}
                </Animated.View>

                {/* Info Box */}
                <Animated.View entering={FadeIn.delay(400)} style={styles.infoBox}>
                    <Ionicons name="information-circle" size={20} color="#666" />
                    <Text style={styles.infoText}>Please provide cleaning equipment & supplies to the help</Text>
                </Animated.View>

                {/* Duration Section */}
                {service.tasks && service.tasks.length > 0 && (
                    <Animated.View entering={FadeInUp.delay(600)} style={styles.section}>
                        <Text style={styles.sectionTitle}>How long does it take?</Text>
                        <Text style={styles.sectionSubtitle}>Approximate time required, customizable as per your need</Text>

                        {service.tasks.map((task, idx) => (
                            <View key={idx} style={styles.taskRow}>
                                <View style={styles.taskLabelRow}>
                                    <MaterialCommunityIcons name="clock-outline" size={20} color="#666" />
                                    <View style={styles.taskTextCol}>
                                        <Text style={styles.taskName}>{task.name}</Text>
                                    </View>
                                </View>
                                <Text style={styles.taskDuration}>{task.duration}</Text>
                            </View>
                        ))}
                    </Animated.View>
                )}

                {/* Exclusions Section */}
                {service.exclusions && service.exclusions.length > 0 && (
                    <Animated.View entering={FadeInUp.delay(700)} style={styles.section}>
                        <Text style={styles.sectionTitle}>What's excluded</Text>
                        {service.exclusions.map((ex, idx) => (
                            <View key={idx} style={styles.exclusionRow}>
                                <Ionicons name="close-circle" size={20} color="#f44336" />
                                <Text style={styles.exclusionText}>{ex}</Text>
                            </View>
                        ))}
                    </Animated.View>
                )}

                <View style={styles.divider} />

                {/* Booking Form */}
                <Animated.View entering={FadeInUp.delay(800)} style={styles.section}>
                    <Text style={styles.sectionTitle}>Booking Details</Text>

                    <Text style={styles.label}>Address</Text>
                    <TextInput
                        style={styles.input}
                        value={address}
                        onChangeText={setAddress}
                        placeholder="Complete address"
                    />

                    <Text style={styles.label}>Select Date</Text>
                    <View style={styles.dateSelector}>
                        {[0, 1, 2].map((offset) => (
                            <TouchableOpacity
                                key={offset}
                                style={[
                                    styles.dateChip,
                                    dateOffset === offset && styles.dateChipActive
                                ]}
                                onPress={() => {
                                    setDateOffset(offset);
                                    setDate(getISTDate(offset));
                                    setSelectedSlot(null); // Reset slot on date change
                                }}
                            >
                                <Text style={[
                                    styles.dateChipText,
                                    dateOffset === offset && styles.dateChipTextActive
                                ]}>{formatDate(offset)}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.label}>Pick Duration (24-hour availability)</Text>
                    {fetchingAvailability ? (
                        <ActivityIndicator color={Colors.light.brandBlue} size="small" style={{ marginVertical: 10 }} />
                    ) : (
                        <View style={styles.slotGrid}>
                            {availableSlots.map((p, idx) => (
                                <TouchableOpacity
                                    key={idx}
                                    style={[
                                        styles.slotCard, 
                                        selectedSlot === p.timeSlot && styles.slotCardActive,
                                        !p.isAvailable && styles.slotCardDisabled
                                    ]}
                                    onPress={() => p.isAvailable && setSelectedSlot(p.timeSlot)}
                                    disabled={!p.isAvailable}
                                >
                                    <Text style={[
                                        styles.slotName, 
                                        selectedSlot === p.timeSlot && styles.slotTextActive,
                                        !p.isAvailable && styles.slotTextDisabled
                                    ]}>{p.timeSlot}</Text>
                                    <Text style={[
                                        styles.slotPrice, 
                                        selectedSlot === p.timeSlot && styles.slotTextActive,
                                        !p.isAvailable && styles.slotTextDisabled
                                    ]}>
                                        {p.isAvailable ? `₹${p.price}` : 'Booked'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </Animated.View>

            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.priceBreakdown}>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Base Price</Text>
                        <Text style={styles.priceValue}>₹{availableSlots.find(s => s.timeSlot === selectedSlot)?.price || 0}</Text>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Tax (18%)</Text>
                        <Text style={styles.priceValue}>₹{Math.round((availableSlots.find(s => s.timeSlot === selectedSlot)?.price || 0) * 0.18)}</Text>
                    </View>
                    <View style={[styles.priceRow, { borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 5, marginTop: 5 }]}>
                        <Text style={[styles.priceLabel, { fontWeight: 'bold', color: '#000' }]}>Total</Text>
                        <Text style={[styles.priceValue, { fontWeight: 'bold', color: Colors.light.brandBlue, fontSize: 18 }]}>
                            ₹{Math.round((availableSlots.find(s => s.timeSlot === selectedSlot)?.price || 0) * 1.18)}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.bookButton} onPress={handleBooking} disabled={bookingLoading}>
                    {bookingLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.bookButtonText}>Confirm Booking</Text>}
                </TouchableOpacity>
            </View>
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
        paddingBottom: 12,
        backgroundColor: Colors.light.brandBlue,
        alignItems: 'center',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 180,
    },
    mainTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 15,
        marginTop: 15,
        color: '#000',
    },
    subGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    subItem: {
        width: (width - 60) / 3,
        marginBottom: 15,
    },
    subImage: {
        width: '100%',
        aspectRatio: 1,
        borderRadius: 12,
        backgroundColor: '#f9f9f9',
        marginBottom: 8,
    },
    subName: {
        fontSize: 12,
        color: '#444',
        fontWeight: '500',
    },
    infoBox: {
        backgroundColor: '#F7F7F7',
        flexDirection: 'row',
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 30,
    },
    infoText: {
        fontSize: 14,
        color: '#555',
        marginLeft: 10,
        flex: 1,
    },
    section: {
        marginBottom: 30,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#000',
    },
    sectionSubtitle: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
        marginBottom: 15,
    },
    taskRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    taskLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    taskTextCol: {
        marginLeft: 12,
    },
    taskName: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
    },
    taskHint: {
        fontSize: 12,
        color: '#999',
    },
    taskDuration: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#000',
    },
    exclusionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    exclusionText: {
        fontSize: 15,
        color: '#555',
        marginLeft: 10,
    },
    divider: {
        height: 8,
        backgroundColor: '#F5F7F8',
        marginHorizontal: -20,
        marginBottom: 30,
    },
    label: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#666',
        marginBottom: 8,
        marginTop: 10,
    },
    input: {
        backgroundColor: '#f5f5f5',
        padding: 12,
        borderRadius: 8,
        fontSize: 16,
        marginBottom: 15,
    },
    dateSelector: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 20,
    },
    dateChip: {
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#ddd',
        backgroundColor: '#f9f9f9',
    },
    dateChipActive: {
        backgroundColor: Colors.light.brandBlue,
        borderColor: Colors.light.brandBlue,
    },
    dateChipText: {
        fontSize: 14,
        color: '#444',
        fontWeight: '500',
    },
    dateChipTextActive: {
        color: '#fff',
        fontWeight: 'bold',
    },
    slotGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    slotCard: {
        width: (width - 50) / 2,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
        justifyContent: 'center',
    },
    slotCardActive: {
        backgroundColor: Colors.light.brandBlue,
        borderColor: Colors.light.brandBlue,
    },
    slotName: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333',
    },
    slotPrice: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
        fontWeight: 'bold',
    },
    slotTextActive: {
        color: '#fff',
    },
    slotCardDisabled: {
        backgroundColor: '#f0f0f0',
        borderColor: '#eee',
        opacity: 0.6,
    },
    slotTextDisabled: {
        color: '#999',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    priceBreakdown: {
        marginBottom: 15,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    priceLabel: {
        fontSize: 14,
        color: '#666',
        flex: 1,
    },
    priceValue: {
        fontSize: 16,
        color: '#333',
        fontWeight: 'bold',
        textAlign: 'right',
        minWidth: 100,
    },
    bookButton: {
        backgroundColor: Colors.light.brandBlue,
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
    },
    bookButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 18,
    },
});
