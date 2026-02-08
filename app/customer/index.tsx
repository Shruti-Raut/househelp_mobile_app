import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, FlatList, Image, Dimensions, StatusBar, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ExpoLocation from 'expo-location';
import axios from 'axios';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;
const { width } = Dimensions.get('window');

// Helper to get full image URL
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

interface Service {
    _id: string;
    name: string;
    images: string[];
    pricing: { timeSlot: string; price: number }[];
    cities: string[];
    type?: 'standard' | 'pack';
}

export default function CustomerHome() {
    const [services, setServices] = useState<Service[]>([]);
    const [locationName, setLocationName] = useState('Select Location');
    const [fetching, setFetching] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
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
        const city = await AsyncStorage.getItem('city');
        const lat = await AsyncStorage.getItem('lastLat');
        const lng = await AsyncStorage.getItem('lastLng');

        if (addr) {
            setLocationName(addr);
        }
        
        if (!city) {
            // Try to auto-detect once
            setFetching(true);
            try {
                const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
                if (status === 'granted') {
                    const loc = await ExpoLocation.getCurrentPositionAsync({});
                    const reverse = await ExpoLocation.reverseGeocodeAsync({
                        latitude: loc.coords.latitude,
                        longitude: loc.coords.longitude
                    });
                    if (reverse.length > 0) {
                        const detectedCity = reverse[0].city || reverse[0].region || 'Pune';
                        const normalized = detectedCity.toLowerCase().includes('pimpri') ? 'Pune' : detectedCity;
                        
                        const fullAddr = [reverse[0].name, reverse[0].street, reverse[0].city]
                            .filter(Boolean).join(', ');

                        await AsyncStorage.setItem('city', normalized);
                        await AsyncStorage.setItem('address', fullAddr);
                        await AsyncStorage.setItem('location', JSON.stringify({
                            latitude: loc.coords.latitude,
                            longitude: loc.coords.longitude
                        }));
                        setLocationName(fullAddr);
                        // Refresh services
                        fetchServices(); 
                    }
                } else {
                    router.push('/customer/map');
                }
            } catch (e) {
                console.error('Auto-detect on home failed:', e);
                router.push('/customer/map');
            } finally {
                setFetching(false);
            }
        }
    };

    const fetchServices = async (isRefreshing = false) => {
        if (!isRefreshing) setFetching(true);
        else setRefreshing(true);
        try {
            const city = await AsyncStorage.getItem('city') || 'Pune';
            const locationStr = await AsyncStorage.getItem('location');
            let lat, lng;
            
            if (locationStr) {
                const loc = JSON.parse(locationStr);
                lat = loc.latitude;
                lng = loc.longitude;
            }

            let url = `${API_URL}/services?city=${city}`;
            if (lat && lng) {
                url = `${API_URL}/services?lat=${lat}&lng=${lng}`;
            }

            const res = await axios.get(url);
            setServices(res.data);
            if (res.data.length === 0) {
                console.log(`No services found for: ${lat ? `Lat:${lat}, Lng:${lng}` : city}`);
            }
        } catch (err: any) {
            console.error('Fetch Services Error:', err);
            Alert.alert('Network Error', `Unable to load services. Please check your connection.`);
            if (err.response?.status === 403 || err.response?.status === 401) {
                await AsyncStorage.clear();
                router.replace('/');
            }
        } finally {
            setFetching(false);
            setRefreshing(false);
        }
    };

    const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

    const handleImageError = (id: string) => {
        setImageErrors(prev => ({ ...prev, [id]: true }));
    };

    const renderServiceCard = ({ item, index }: { item: Service, index: number }) => (
        <Animated.View 
            entering={ZoomIn.duration(600).delay(index * 100)} 
            style={styles.serviceItemWrapper}
        >
            <TouchableOpacity
                style={styles.serviceItem}
                onPress={() => {
                    if (item.type === 'pack') {
                        router.push(`/customer/insta-help/${item._id}` as any);
                    } else {
                        router.push(`/customer/service/${item._id}` as any);
                    }
                }}
            >
                <View style={styles.imageContainer}>
                    {item.images.length > 0 && !imageErrors[item._id] ? (
                        <Image 
                            source={{ uri: getImageUrl(item.images[0]) }} 
                            style={styles.serviceIcon} 
                            resizeMode="contain" 
                            onError={() => handleImageError(item._id)}
                        />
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

            <ScrollView 
                showsVerticalScrollIndicator={false} 
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={() => fetchServices(true)} />
                }
            >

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
                                <TouchableOpacity style={styles.retryButton} onPress={() => fetchServices(false)}>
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
