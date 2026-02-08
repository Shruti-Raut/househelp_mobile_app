import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, Image, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as ExpoLocation from 'expo-location';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import Animated, { FadeInUp, FadeInDown, BounceIn } from 'react-native-reanimated';
import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;

export default function RegisterScreen() {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState('customer');
    const [city, setCity] = useState('');
    const [serviceCategory, setServiceCategory] = useState('');
    const [aadharImage, setAadharImage] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [availableServices, setAvailableServices] = useState<any[]>([]);
    const [showServiceModal, setShowServiceModal] = useState(false);
    const [fetchingServices, setFetchingServices] = useState(false);
    const [detectingCity, setDetectingCity] = useState(false);
    const router = useRouter();

    React.useEffect(() => {
        if (role === 'provider') {
            fetchServices();
        }
    }, [role]);

    React.useEffect(() => {
        autoDetectCity();
    }, []);

    const autoDetectCity = async () => {
        setDetectingCity(true);
        try {
            const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            const loc = await ExpoLocation.getCurrentPositionAsync({});
            const reverse = await ExpoLocation.reverseGeocodeAsync({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude
            });

            if (reverse.length > 0) {
                const detectedCity = reverse[0].city || reverse[0].region || '';
                if (detectedCity) {
                    // Normalize "Pimpri Chinchwad" to "Pune" for consistency
                    const normalized = detectedCity.toLowerCase().includes('pimpri') ? 'Pune' : detectedCity;
                    setCity(normalized);
                }
            }
        } catch (err) {
            console.warn('Auto-detect city failed:', err);
        } finally {
            setDetectingCity(false);
        }
    };

    const fetchServices = async () => {
        setFetchingServices(true);
        try {
            const res = await axios.get(`${API_URL}/services?all=true`);
            setAvailableServices(res.data);
        } catch (err) {
            console.error('Fetch Services Error:', err);
        } finally {
            setFetchingServices(false);
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
        });

        if (!result.canceled) {
            setAadharImage(result.assets[0]);
        }
    };

    const handleRegister = async () => {
        console.log('DEBUG: handleRegister called');
        if (!name || !phone || !password || !city) {
            Alert.alert('Error', 'Please fill all required fields');
            return;
        }

        if (role === 'provider' && (!serviceCategory || !aadharImage)) {
            Alert.alert('Error', 'Providers must provide category and Aadhar card');
            return;
        }

        setLoading(true);

        let lat, lng;
        try {
            const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                const loc = await ExpoLocation.getCurrentPositionAsync({});
                lat = loc.coords.latitude;
                lng = loc.coords.longitude;
            }
        } catch (e) {
            console.warn('Could not get location during registration:', e);
        }

        const formData = new FormData();
        formData.append('name', name);
        formData.append('phone', phone);
        formData.append('password', password);
        formData.append('role', role);
        formData.append('city', city);
        if (lat) formData.append('lat', lat.toString());
        if (lng) formData.append('lng', lng.toString());

        if (role === 'provider') {
            formData.append('serviceCategory', serviceCategory);
            formData.append('aadhar', {
                uri: aadharImage.uri,
                name: 'aadhar.jpg',
                type: 'image/jpeg',
            } as any);
        }

        try {
            console.log(`[Registration] Sending request to: ${API_URL}/auth/register`);
            console.log(`[Registration] Form Data:`, JSON.stringify(Object.fromEntries((formData as any).getParts().map((p: any) => [p.fieldName, p.string || 'FILE'])), null, 2));
            
            const response = await axios.post(`${API_URL}/auth/register`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            
            console.log('[Registration] Success:', response.data);
            Alert.alert('Success', role === 'provider'
                ? 'Account created! Please wait for admin approval before logging in.'
                : 'Account created! Please login.');
            router.replace('/');
        } catch (err: any) {
            console.error('[Registration] Error Details:', {
                message: err.message,
                status: err.response?.status,
                data: err.response?.data,
                url: `${API_URL}/auth/register`
            });
            Alert.alert('Error', err.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Animated.View entering={FadeInUp.duration(800)} style={styles.card}>
                <Animated.Image
                    entering={BounceIn.delay(400)}
                    source={require('@/assets/images/NEATO.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
                <Animated.Text entering={FadeInDown.delay(600)} style={styles.title}>Register</Animated.Text>

                <TextInput
                    style={styles.input}
                    placeholder="Full Name *"
                    value={name}
                    onChangeText={setName}
                    placeholderTextColor="#888"
                />

                <TextInput
                    style={styles.input}
                    placeholder="Phone Number *"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholderTextColor="#888"
                />

                <View style={styles.passwordContainer}>
                    <TextInput
                        style={styles.passwordInput}
                        placeholder="Password *"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                        placeholderTextColor="#888"
                    />
                    <TouchableOpacity 
                        style={styles.eyeIcon} 
                        onPress={() => setShowPassword(!showPassword)}
                    >
                        <Ionicons 
                            name={showPassword ? "eye-off" : "eye"} 
                            size={24} 
                            color="#888" 
                        />
                    </TouchableOpacity>
                </View>

                <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput
                        style={[styles.input, { flex: 1, marginBottom: 0 }]}
                        placeholder="City (Detecting...) *"
                        value={city}
                        onChangeText={setCity}
                        placeholderTextColor="#888"
                    />
                    {detectingCity && (
                        <ActivityIndicator 
                            size="small" 
                            color={Colors.light.brandBlue} 
                            style={{ position: 'absolute', right: 15 }} 
                        />
                    )}
                </View>
                <Text style={styles.hintText}>Dynamic detection based on your current location</Text>

                <Text style={styles.label}>Select Role:</Text>
                <View style={styles.roleContainer}>
                    <TouchableOpacity
                        style={[styles.roleButton, role === 'customer' && styles.roleButtonActive]}
                        onPress={() => setRole('customer')}
                    >
                        <Text style={[styles.roleText, role === 'customer' && styles.roleTextActive]}>Customer</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.roleButton, role === 'provider' && styles.roleButtonActive]}
                        onPress={() => setRole('provider')}
                    >
                        <Text style={[styles.roleText, role === 'provider' && styles.roleTextActive]}>Provider</Text>
                    </TouchableOpacity>
                </View>

                {role === 'provider' && (
                    <View style={{ width: '100%' }}>
                        <TouchableOpacity 
                            style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]} 
                            onPress={() => setShowServiceModal(true)}
                        >
                            <Text style={{ color: serviceCategory ? '#000' : '#888', fontSize: 16 }}>
                                {serviceCategory || "Select Service Category *"}
                            </Text>
                            <Ionicons name="chevron-down" size={20} color="#888" />
                        </TouchableOpacity>

                        {/* Service Selection Modal */}
                        <Modal 
                            visible={showServiceModal} 
                            transparent 
                            animationType="fade"
                            onRequestClose={() => setShowServiceModal(false)}
                        >
                            <View style={styles.modalOverlay}>
                                <View style={styles.modalContent}>
                                    <Text style={styles.modalTitle}>Choose Your Service</Text>
                                    {fetchingServices ? (
                                        <ActivityIndicator color={Colors.light.brandBlue} size="large" />
                                    ) : (
                                        <ScrollView style={{ maxHeight: 300 }}>
                                            {availableServices.map((s) => (
                                                <TouchableOpacity
                                                    key={s._id}
                                                    style={styles.serviceOption}
                                                    onPress={() => {
                                                        setServiceCategory(s.name);
                                                        setShowServiceModal(false);
                                                    }}
                                                >
                                                    <Text style={styles.serviceOptionText}>{s.name}</Text>
                                                </TouchableOpacity>
                                            ))}
                                            {availableServices.length === 0 && (
                                                <Text style={styles.emptyText}>No services available</Text>
                                            )}
                                        </ScrollView>
                                    )}
                                    <TouchableOpacity 
                                        style={styles.closeButton} 
                                        onPress={() => setShowServiceModal(false)}
                                    >
                                        <Text style={styles.closeButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </Modal>

                        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                            <Text style={styles.imagePickerText}>
                                {aadharImage ? 'Aadhar Uploaded ✓' : 'Upload Aadhar Card Image *'}
                            </Text>
                        </TouchableOpacity>
                        {aadharImage && (
                            <Image source={{ uri: aadharImage.uri }} style={styles.previewImage} />
                        )}
                    </View>
                )}

                <TouchableOpacity
                    style={styles.button}
                    onPress={handleRegister}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={Colors.light.brandBeige} />
                    ) : (
                        <Text style={styles.buttonText}>Register</Text>
                    )}
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                    <Text style={styles.linkText}>Already have an account? Login</Text>
                </TouchableOpacity>
            </Animated.View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: Colors.light.brandBeige,
        justifyContent: 'center',
        padding: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        alignItems: 'center',
    },
    logo: {
        width: 80,
        height: 80,
        marginBottom: 10,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
        textAlign: 'center',
        marginBottom: 5,
    },
    input: {
        width: '100%',
        backgroundColor: '#f9f9f9',
        borderWidth: 1,
        borderColor: '#eee',
        padding: 15,
        borderRadius: 10,
        marginBottom: 15,
        fontSize: 16,
        color: '#000',
    },
    passwordContainer: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f9f9f9',
        borderWidth: 1,
        borderColor: '#eee',
        borderRadius: 10,
        marginBottom: 15,
    },
    passwordInput: {
        flex: 1,
        padding: 15,
        fontSize: 16,
        color: '#000',
    },
    eyeIcon: {
        padding: 10,
    },
    label: {
        width: '100%',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#444',
    },
    roleContainer: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    roleButton: {
        flex: 1,
        padding: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 10,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    roleButtonActive: {
        backgroundColor: Colors.light.brandBlue,
        borderColor: Colors.light.brandBlue,
    },
    roleText: {
        fontSize: 14,
        color: '#666',
    },
    roleTextActive: {
        color: Colors.light.brandBeige,
        fontWeight: 'bold',
    },
    imagePicker: {
        width: '100%',
        backgroundColor: '#f0f0f0',
        padding: 15,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#ddd',
        borderStyle: 'dashed',
        alignItems: 'center',
        marginBottom: 15,
    },
    imagePickerText: {
        color: Colors.light.brandBlue,
        fontWeight: 'bold',
    },
    previewImage: {
        width: '100%',
        height: 150,
        borderRadius: 10,
        marginBottom: 15,
    },
    button: {
        width: '100%',
        backgroundColor: Colors.light.brandBlue,
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 10,
    },
    buttonText: {
        color: Colors.light.brandBeige,
        fontSize: 18,
        fontWeight: 'bold',
    },
    hintText: {
        fontSize: 12,
        color: '#888',
        marginTop: 4,
        marginLeft: 4,
    },
    linkText: {
        color: Colors.light.brandBlue,
        textAlign: 'center',
        fontSize: 16,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '90%',
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        elevation: 10,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
        marginBottom: 15,
        textAlign: 'center',
    },
    serviceOption: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    serviceOptionText: {
        fontSize: 16,
        color: '#333',
    },
    closeButton: {
        marginTop: 15,
        padding: 10,
        alignItems: 'center',
    },
    closeButtonText: {
        color: 'red',
        fontWeight: 'bold',
    },
    emptyText: {
        textAlign: 'center',
        color: '#888',
        padding: 20,
    }
});
