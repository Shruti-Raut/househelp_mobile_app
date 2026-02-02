import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, FlatList, Image, Dimensions, StatusBar, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL;
const { width } = Dimensions.get('window');

interface Service {
    _id: string;
    name: string;
    images: string[];
    pricing: { timeSlot: string; price: number }[];
    cities: string[];
}

export default function CustomerHome() {
    const [services, setServices] = useState<Service[]>([]);
    const [locationName, setLocationName] = useState('Select Location');
    const [fetching, setFetching] = useState(true);
    const router = useRouter();

    useFocusEffect(
        useCallback(() => {
            loadUserLocation();
            fetchServices();
        }, [])
    );

    useEffect(() => {
        fetchServices();
        loadUserLocation();
    }, []);

    const loadUserLocation = async () => {
        const addr = await AsyncStorage.getItem('address');
        if (addr) setLocationName(addr);
    };

    const fetchServices = async () => {
        try {
            const city = await AsyncStorage.getItem('city') || 'Pune';
            const res = await axios.get(`${API_URL}/services?city=${city}`);
            setServices(res.data);
            if (res.data.length === 0) {
                console.log(`No services found for city: ${city}`);
            }
        } catch (err: any) {
            console.error('Fetch Services Error:', err);
            Alert.alert('Network Error', `Unable to load services for ${API_URL}. Please check your connection.`);
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            }
        } finally {
            setFetching(false);
        }
    };

    const renderServiceCard = ({ item, index }: { item: Service, index: number }) => (
        <Animated.View 
            entering={ZoomIn.duration(600).delay(index * 100)} 
            style={styles.serviceItemWrapper}
        >
            <TouchableOpacity
                style={styles.serviceItem}
                onPress={() => router.push(`/customer/service/${item._id}` as any)}
            >
                <View style={styles.imageContainer}>
                    {item.images.length > 0 ? (
                        <Image source={{ uri: `${API_URL}${item.images[0]}` }} style={styles.serviceIcon} resizeMode="contain" />
                    ) : (
                        <Ionicons name="construct" size={40} color={Colors.light.brandBlue} />
                    )}
                </View>
                <Text style={styles.serviceName} numberOfLines={2}>{item.name}</Text>
            </TouchableOpacity>
        </Animated.View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.light.brandBlue} />

            {/* Blue Header Area */}
            <View style={styles.brandHeader}>
                <View style={styles.topRow}>
                    <TouchableOpacity style={styles.locationContainer} onPress={() => router.push('/customer/map')}>
                        <View>
                            <View style={styles.locationLabelRow}>
                                <Ionicons name="location" size={18} color={Colors.light.brandBeige} />
                                <Text style={styles.locationLabel}>Current Location</Text>
                                <Ionicons name="chevron-down" size={16} color={Colors.light.brandBeige} />
                            </View>
                            <Text style={styles.streetText} numberOfLines={1}>{locationName}</Text>
                        </View>
                    </TouchableOpacity>

                    <View style={styles.headerActions}>
                        <TouchableOpacity style={styles.profileButton} onPress={() => router.push('/customer/settings')}>
                            <Ionicons name="person-circle" size={40} color={Colors.light.brandBeige} style={{ opacity: 0.9 }} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                <Text style={styles.sectionTitle}>Our Services</Text>

                {fetching ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={Colors.light.brandBlue} />
                        <Text style={styles.loadingText}>Fetching best help for you...</Text>
                    </View>
                ) : (
                    <FlatList
                        data={services}
                        renderItem={renderServiceCard}
                        keyExtractor={item => item._id}
                        numColumns={3}
                        scrollEnabled={false}
                        columnWrapperStyle={styles.gridRow}
                        contentContainerStyle={styles.gridContainer}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Ionicons name="alert-circle-outline" size={48} color={Colors.light.brandBlue} style={{ opacity: 0.5 }} />
                                <Text style={styles.emptyText}>No services available in this city yet.</Text>
                                <TouchableOpacity style={styles.retryButton} onPress={fetchServices}>
                                    <Text style={styles.retryText}>Retry</Text>
                                </TouchableOpacity>
                            </View>
                        }
                    />
                )}

            </ScrollView>

            {/* Bottom Tabs */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={styles.navItem}>
                    <Ionicons name="home" size={24} color={Colors.light.brandBlue} />
                    <Text style={[styles.navText, { color: Colors.light.brandBlue }]}>Home</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={() => router.push('/customer/history')}>
                    <Ionicons name="calendar-outline" size={24} color="#666" />
                    <Text style={styles.navText}>Bookings</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.brandBeige,
    },
    brandHeader: {
        backgroundColor: Colors.light.brandBlue,
        paddingHorizontal: 20,
        paddingBottom: 15,
        paddingTop: 10,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    locationContainer: {
        flex: 0.8,
    },
    locationLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    locationLabel: {
        color: Colors.light.brandBeige,
        fontSize: 12,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    streetText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 2,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileButton: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingBottom: 100,
        paddingTop: 10,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
        marginHorizontal: 20,
        marginBottom: 12,
    },
    gridContainer: {
        paddingHorizontal: 15,
    },
    gridRow: {
        justifyContent: 'flex-start',
        marginBottom: 20,
    },
    serviceItemWrapper: {
        width: (width - 60) / 3,
        marginHorizontal: 5,
    },
    serviceItem: {
        width: '100%',
        alignItems: 'center',
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#fff',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    serviceIcon: {
        width: '70%',
        height: '70%',
    },
    serviceName: {
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
        color: Colors.light.brandBlue,
        lineHeight: 16,
    },
    bottomNav: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 70,
        backgroundColor: '#fff',
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        paddingBottom: 10,
    },
    navItem: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    navText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
        marginTop: 2,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 50,
        paddingHorizontal: 40,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 20,
    },
    retryButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: Colors.light.brandBlue,
        borderRadius: 8,
    },
    retryText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    loadingContainer: {
        marginTop: 50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 15,
        fontSize: 16,
        color: Colors.light.brandBlue,
        fontWeight: '500',
    },
});
