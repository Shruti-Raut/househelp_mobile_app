import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, ActivityIndicator, Alert, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Animated, { FadeInUp, FadeInDown, FadeIn, BounceIn } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL;
const { width } = Dimensions.get('window');

interface Task {
    name: string;
    duration: string;
}

interface Service {
    _id: string;
    name: string;
    images: string[];
    pricing: { timeSlot: string; price: number }[];
    tasks: Task[];
    exclusions: string[];
}

export default function ServiceDetails() {
    const { id } = useLocalSearchParams();
    const [service, setService] = useState<Service | null>(null);
    const [loading, setLoading] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
    const [address, setAddress] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const router = useRouter();

    useEffect(() => {
        fetchService();
        loadStoredInfo();
    }, [id]);

    const loadStoredInfo = async () => {
        const addr = await AsyncStorage.getItem('address');
        if (addr) setAddress(addr);
    };

    const fetchService = async () => {
        try {
            const res = await axios.get(`${API_URL}/services`);
            const found = res.data.find((s: any) => s._id === id);
            setService(found);
            if (found && found.pricing.length > 0) {
                setSelectedSlot(found.pricing[0].timeSlot);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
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

            await axios.post(`${API_URL}/bookings`, {
                serviceId: id,
                address,
                city: city || 'Your City',
                date,
                timeSlot: selectedSlot,
                location
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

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

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Animated.Text entering={FadeInDown} style={styles.mainTitle}>One help who can do it all</Animated.Text>

                {/* Sub-services Grid (Mocking from images) */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.subGrid}>
                    {service.images.slice(0, 6).map((img, idx) => (
                        <View key={idx} style={styles.subItem}>
                            <Image source={{ uri: `${API_URL}${img}` }} style={styles.subImage} />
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

                    <Text style={styles.label}>Pick Duration (24-hour availability)</Text>
                    <View style={styles.slotGrid}>
                        {service.pricing.map((p, idx) => (
                            <TouchableOpacity
                                key={idx}
                                style={[styles.slotCard, selectedSlot === p.timeSlot && styles.slotCardActive]}
                                onPress={() => setSelectedSlot(p.timeSlot)}
                            >
                                <Text style={[styles.slotName, selectedSlot === p.timeSlot && styles.slotTextActive]}>{p.timeSlot}</Text>
                                <Text style={[styles.slotPrice, selectedSlot === p.timeSlot && styles.slotTextActive]}>₹{p.price}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.View>

            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.priceBreakdown}>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Base Price</Text>
                        <Text style={styles.priceValue}>₹{service.pricing.find(p => p.timeSlot === selectedSlot)?.price || 0}</Text>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Tax (18%)</Text>
                        <Text style={styles.priceValue}>₹{Math.round((service.pricing.find(p => p.timeSlot === selectedSlot)?.price || 0) * 0.18)}</Text>
                    </View>
                    <View style={[styles.priceRow, { borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 5, marginTop: 5 }]}>
                        <Text style={[styles.priceLabel, { fontWeight: 'bold', color: '#000' }]}>Total</Text>
                        <Text style={[styles.priceValue, { fontWeight: 'bold', color: Colors.light.brandBlue, fontSize: 18 }]}>
                            ₹{Math.round((service.pricing.find(p => p.timeSlot === selectedSlot)?.price || 0) * 1.18)}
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
        paddingBottom: 120,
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
    slotGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    slotCard: {
        width: (width - 60) / 2,
        padding: 15,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    slotCardActive: {
        backgroundColor: Colors.light.brandBlue,
        borderColor: Colors.light.brandBlue,
    },
    slotName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    slotPrice: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
    },
    slotTextActive: {
        color: '#fff',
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
    },
    priceValue: {
        fontSize: 14,
        color: '#333',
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
