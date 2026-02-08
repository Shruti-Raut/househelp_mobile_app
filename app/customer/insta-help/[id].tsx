import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, ActivityIndicator, Alert, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Animated, { FadeInUp, FadeInDown, FadeIn } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';
import { scheduleBookingAlarms } from '@/services/alarmService';

const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;
const { width } = Dimensions.get('window');

const getImageUrl = (path: string) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_URL}${normalizedPath}`;
};

interface DurationPack {
    duration: number;
    label: string;
    price: number;
    originalPrice: number;
}

interface Task {
    name: string;
    duration: string;
    icon: string;
}

interface Service {
    _id: string;
    name: string;
    images: string[];
    durationPacks: DurationPack[];
    tasks: Task[];
    exclusions: string[];
}

export default function InstaHelpDetails() {
    const { id } = useLocalSearchParams();
    const [service, setService] = useState<Service | null>(null);
    const [loading, setLoading] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [availableSlots, setAvailableSlots] = useState<{ timeSlot: string; price: number; isAvailable: boolean }[]>([]);
    const [fetchingAvailability, setFetchingAvailability] = useState(false);
    
    // Selection states
    const [selectedPack, setSelectedPack] = useState<DurationPack | null>(null);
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
        if (service && date && selectedPack) {
            fetchAvailability();
        }
    }, [service, date, selectedPack]);

    const loadStoredInfo = async () => {
        const addr = await AsyncStorage.getItem('address');
        if (addr) setAddress(addr);
    };

    const fetchService = async () => {
        try {
            const res = await axios.get(`${API_URL}/services`);
            const found = res.data.find((s: any) => s._id === id);
            setService(found);
            if (found?.durationPacks?.length > 0) {
                setSelectedPack(found.durationPacks[0]);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchAvailability = async () => {
        let latitude, longitude;
        try {
            const locStr = await AsyncStorage.getItem('location');
            if (locStr) {
                const loc = JSON.parse(locStr);
                latitude = loc.latitude;
                longitude = loc.longitude;
            }
        } catch (e) {
            console.error('Location parse error:', e);
        }

        if (!latitude || !longitude) return;

        setFetchingAvailability(true);
        try {
            const res = await axios.get(`${API_URL}/services/${id}/availability`, {
                params: { 
                    date, 
                    lat: latitude, 
                    lng: longitude,
                    duration: selectedPack?.duration 
                }
            });
            setAvailableSlots(res.data.availability || []);
            
            // Re-validate current slot or select first available
            if (res.data.availability && res.data.availability.length > 0) {
                const stillValid = res.data.availability.find((s: any) => s.timeSlot === selectedSlot && s.isAvailable);
                if (!stillValid) {
                    const firstAvailable = res.data.availability.find((s: any) => s.isAvailable);
                    setSelectedSlot(firstAvailable ? firstAvailable.timeSlot : null);
                }
            }
        } catch (err) {
            console.error('Fetch Availability Error:', err);
        } finally {
            setFetchingAvailability(false);
        }
    };

    const handleBooking = async () => {
        if (!selectedSlot || !address || !selectedPack) {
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
                location,
                selectedPack: {
                    duration: selectedPack.duration,
                    label: selectedPack.label,
                    price: selectedPack.price
                },
                selectedTasks: service?.tasks.map(t => ({ name: t.name }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.booking) {
                scheduleBookingAlarms(response.data.booking as any).catch(e => console.error('Alarm schedule failed:', e));
            }

            Alert.alert('Success', 'Booking confirmed!');
            router.push('/customer/history');
        } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to create booking');
        } finally {
            setBookingLoading(false);
        }
    };

    if (loading) return <View style={styles.centered}><ActivityIndicator color={Colors.light.brandBlue} /></View>;
    if (!service) return <View style={styles.centered}><Text>Service not found</Text></View>;

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>{service.name}</Text>
                    <View style={styles.ratingRow}>
                        <Ionicons name="star" size={14} color="#FFD700" />
                        <Text style={styles.ratingText}>4.8 (2.4k reviews)</Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.headerBtn}>
                    <Ionicons name="share-outline" size={24} color="#000" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                
                {/* Horizontal Duration Tiers */}
                <Animated.View entering={FadeInDown.delay(100)} style={styles.tierSection}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tierContainer}>
                        {service.durationPacks.map((pack, idx) => (
                            <TouchableOpacity 
                                key={idx} 
                                style={[styles.tierCard, selectedPack?.label === pack.label && styles.tierCardActive]}
                                onPress={() => setSelectedPack(pack)}
                            >
                                <Text style={[styles.tierLabel, selectedPack?.label === pack.label && styles.tierTextActive]}>{pack.label}</Text>
                                <View style={styles.tierPriceCol}>
                                    <Text style={[styles.tierPrice, selectedPack?.label === pack.label && styles.tierTextActive]}>₹{pack.price}</Text>
                                    <Text style={[styles.tierOldPrice, selectedPack?.label === pack.label && styles.tierTextActiveSemi]}>₹{pack.originalPrice}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </Animated.View>

                {/* Task Grid */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
                    <Text style={styles.sectionTitle}>What's included in this pack?</Text>
                    <View style={styles.taskGrid}>
                        {service.tasks.map((task, idx) => (
                            <View key={idx} style={styles.taskItem}>
                                <View style={styles.iconCircle}>
                                    <Ionicons name="checkmark-circle" size={24} color={Colors.light.brandBlue} />
                                </View>
                                <Text style={styles.taskName}>{task.name}</Text>
                                <Text style={styles.taskDuration}>{task.duration}</Text>
                            </View>
                        ))}
                    </View>
                </Animated.View>

                <View style={styles.divider} />

                {/* Availability Section */}
                <Animated.View entering={FadeInUp.delay(300)} style={styles.section}>
                    <Text style={styles.sectionTitle}>Select Date & Time</Text>
                    
                    <TextInput
                        style={styles.input}
                        value={address}
                        onChangeText={setAddress}
                        placeholder="Complete address"
                    />

                    <Text style={styles.sectionTitle}>Select Date</Text>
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

                    {fetchingAvailability ? (
                        <ActivityIndicator color={Colors.light.brandBlue} style={{ marginVertical: 20 }} />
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
                                    <Text style={[styles.slotName, selectedSlot === p.timeSlot && styles.slotTextActive]}>{p.timeSlot}</Text>
                                    <Text style={[styles.slotPrice, selectedSlot === p.timeSlot && styles.slotTextActive]}>
                                        {p.isAvailable ? 'Available' : 'Booked'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </Animated.View>

            </ScrollView>

            {/* Sticky Footer */}
            <View style={styles.footer}>
                <View style={styles.priceBreakdown}>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Base Price</Text>
                        <Text style={styles.priceValue}>₹{selectedPack?.price || 0}</Text>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>GST (18%)</Text>
                        <Text style={styles.priceValue}>₹{Math.round((selectedPack?.price || 0) * 0.18)}</Text>
                    </View>
                    <View style={[styles.priceRow, { borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 5, marginTop: 5 }]}>
                        <Text style={[styles.priceLabel, { fontWeight: 'bold', color: '#000' }]}>Total</Text>
                        <Text style={[styles.priceValue, { fontWeight: 'bold', color: Colors.light.brandBlue, fontSize: 18 }]}>
                            ₹{Math.round((selectedPack?.price || 0) * 1.18)}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.bookButton} onPress={handleBooking} disabled={bookingLoading}>
                    {bookingLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.bookButtonText}>Book Now</Text>}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        paddingHorizontal: 20, 
        paddingTop: 50, 
        paddingBottom: 15,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
    },
    headerBtn: { padding: 8 },
    headerTitleContainer: { alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
    ratingText: { fontSize: 12, color: '#666', marginLeft: 4 },
    scrollContent: { paddingBottom: 180 },
    tierSection: { marginVertical: 20 },
    tierContainer: { paddingHorizontal: 20, gap: 12 },
    tierCard: { 
        width: 130, 
        padding: 15, 
        borderRadius: 16, 
        borderWidth: 1.5, 
        borderColor: '#E0E0E0', 
        backgroundColor: '#F9F9F9' 
    },
    tierCardActive: { borderColor: Colors.light.brandBlue, backgroundColor: '#E3F2FD' },
    tierLabel: { fontSize: 16, fontWeight: 'bold', color: '#000' },
    tierPriceCol: { marginTop: 8 },
    tierPrice: { fontSize: 18, fontWeight: '800', color: Colors.light.brandBlue },
    tierOldPrice: { fontSize: 12, textDecorationLine: 'line-through', color: '#999' },
    tierTextActive: { color: Colors.light.brandBlue },
    tierTextActiveSemi: { color: '#5C6BC0' },
    section: { paddingHorizontal: 20, marginBottom: 25 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
    taskGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    taskItem: { width: '48%', marginBottom: 15, backgroundColor: '#f9f9f9', padding: 12, borderRadius: 12 },
    iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    taskName: { fontSize: 14, fontWeight: '600', color: '#333' },
    taskDuration: { fontSize: 12, color: '#666', marginTop: 2 },
    divider: { height: 8, backgroundColor: '#F5F5F5', marginBottom: 25 },
    input: { backgroundColor: '#f5f5f5', padding: 15, borderRadius: 12, fontSize: 16, marginBottom: 15 },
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
    slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    slotCard: { width: (width - 50) / 2, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
    slotCardActive: { backgroundColor: Colors.light.brandBlue, borderColor: Colors.light.brandBlue },
    slotCardDisabled: { opacity: 0.3 },
    slotName: { fontSize: 13, fontWeight: '600', color: '#333' },
    slotPrice: { fontSize: 12, marginTop: 4, fontWeight: 'bold', color: '#666' },
    slotTextActive: { color: '#fff' },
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
    bookButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
