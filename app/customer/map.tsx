import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator, Alert, Platform } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/constants/theme';
import MapComponent from '@/components/MapComponent';

const { width, height } = Dimensions.get('window');

function LocationPicker() {
    const [location, setLocation] = useState<any>(null);
    const [address, setAddress] = useState('Fetching address...');
    const [city, setCity] = useState('');
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const geocodeTimeoutRef = useRef<any>(null);
    const lastCoordsRef = useRef<{ latitude: number, longitude: number } | null>(null);
    const lastGeocodeTimeRef = useRef<number>(Date.now() - 5000);

    useEffect(() => {
        (async () => {
            try {
                let { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert('Permission Denied', 'Please allow location access to continue');
                    setLoading(false);
                    return;
                }

                // Try to get current position
                let loc;
                try {
                    loc = await Location.getCurrentPositionAsync({ 
                        accuracy: Location.Accuracy.High
                    });
                } catch (e) {
                    console.warn('getCurrentPositionAsync failed, trying getLastKnownPositionAsync:', e);
                    loc = await Location.getLastKnownPositionAsync();
                }

                if (loc) {
                    const initialLoc = {
                        latitude: loc.coords.latitude,
                        longitude: loc.coords.longitude,
                        latitudeDelta: 0.005,
                        longitudeDelta: 0.005,
                    };
                    setLocation(initialLoc);
                    reverseGeocode(loc.coords.latitude, loc.coords.longitude, true);
                } else {
                    throw new Error('Could not determine location');
                }
            } catch (err: any) {
                console.warn('Initial location fetch failed:', err.message);
                // Fallback to Pune coordinates if everything fails
                const fallback = {
                    latitude: 18.5204, // Pune
                    longitude: 73.8567,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                };
                setLocation(fallback);
                reverseGeocode(fallback.latitude, fallback.longitude, true);
            } finally {
                setLoading(false);
            }
        })();

        return () => {
            if (geocodeTimeoutRef.current) {
                clearTimeout(geocodeTimeoutRef.current);
            }
        };
    }, []);

    const reverseGeocode = async (lat: number, lng: number, force = false) => {
        // Clear any pending geocode request
        if (geocodeTimeoutRef.current) {
            clearTimeout(geocodeTimeoutRef.current);
        }

        // Throttle: Ensure at least 3 seconds between API calls
        const now = Date.now();
        const timeSinceLast = now - lastGeocodeTimeRef.current;
        const debounceTime = force ? 0 : 800; // Small delay to wait for drag to settle
        const throttleRemaining = 3000 - timeSinceLast;
        const waitTime = force ? 0 : Math.max(debounceTime, throttleRemaining);

        // Check if movement is significant (e.g., > 0.0001 degrees ~ 10m)
        if (!force && lastCoordsRef.current) {
            const latDiff = Math.abs(lastCoordsRef.current.latitude - lat);
            const lngDiff = Math.abs(lastCoordsRef.current.longitude - lng);
            if (latDiff < 0.0001 && lngDiff < 0.0001) {
                return;
            }
        }

        // Debounce + Throttle
        geocodeTimeoutRef.current = setTimeout(async () => {
            try {
                lastGeocodeTimeRef.current = Date.now();
                let result = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
                
                if (result.length > 0) {
                    const addr = result[0];
                    const fullAddr = [addr.name, addr.street, addr.city, addr.region]
                        .filter(Boolean)
                        .join(', ');
                    setAddress(fullAddr || 'Address found');
                    setCity(addr.city || addr.region || '');
                    lastCoordsRef.current = { latitude: lat, longitude: lng };
                } else {
                    setAddress(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)} (Address not found)`);
                }
            } catch (e: any) {
                console.warn('Geocoding error:', e.message);
                setAddress('Address temporarily unavailable');
            }
        }, waitTime);
    };

    const handleConfirm = async () => {
        if (!location) return;

        let finalCity = city;
        if (!finalCity) {
            // If geocoding failed, ask user to select from popular cities
            Alert.alert(
                "Select City",
                "We couldn't detect your city. Please select one:",
                [
                    { text: "Mumbai", onPress: () => saveLocation('Mumbai') },
                    { text: "Pune", onPress: () => saveLocation('Pune') },
                    { text: "Cancel", style: "cancel" }
                ]
            );
            return;
        }

        const normalizedCity = finalCity.toLowerCase().includes('pimpri') ? 'Pune' : finalCity;
        saveLocation(normalizedCity);
    };

    const saveLocation = async (selectedCity: string) => {
        try {
            if (!location) return;
            
            await AsyncStorage.setItem('location', JSON.stringify({ 
                latitude: location.latitude, 
                longitude: location.longitude 
            }));
            await AsyncStorage.setItem('address', address);
            await AsyncStorage.setItem('city', selectedCity);

            Alert.alert(
                'Location Set', 
                `Selected: ${selectedCity}`,
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error) {
            console.error('Save Location Error:', error);
            Alert.alert('Error', 'Failed to save location. Please try again.');
        }
    };

    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Select Current Location</Text>
            </View>

            {location ? (
                <MapComponent
                    location={location}
                    onRegionChange={(region: any) => {
                        setLocation(region);
                        reverseGeocode(region.latitude, region.longitude);
                    }}
                />
            ) : (
                <View style={[styles.map, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#eee' }]}>
                    <ActivityIndicator size="large" color={Colors.light.brandBlue} />
                </View>
            )}

            <View style={styles.addressCard}>
                <View style={styles.addressRow}>
                    <Ionicons name="location" size={24} color={Colors.light.brandBlue} />
                    <View style={styles.addressCol}>
                        <Text style={styles.addressLabel}>Current Address</Text>
                        <Text style={styles.addressText} numberOfLines={2}>{address}</Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
                    <Text style={styles.confirmText}>Confirm Location</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

export default LocationPicker;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        elevation: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginLeft: 15,
    },
    map: {
        width: width,
        height: height,
    },
    addressCard: {
        position: 'absolute',
        bottom: 40,
        left: 20,
        right: 20,
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 20,
        elevation: 10,
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    addressCol: {
        marginLeft: 12,
        flex: 1,
    },
    addressLabel: {
        fontSize: 12,
        color: '#888',
        fontWeight: 'bold',
    },
    addressText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginTop: 4,
    },
    confirmButton: {
        backgroundColor: Colors.light.brandBlue,
        padding: 18,
        borderRadius: 12,
        alignItems: 'center',
    },
    confirmText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
