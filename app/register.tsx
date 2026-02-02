import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, Image } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import Animated, { FadeInUp, FadeInDown, BounceIn } from 'react-native-reanimated';
import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL;

export default function RegisterScreen() {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('customer');
    const [city, setCity] = useState('');
    const [serviceCategory, setServiceCategory] = useState('');
    const [aadharImage, setAadharImage] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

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
        if (!name || !phone || !password || !city) {
            Alert.alert('Error', 'Please fill all required fields');
            return;
        }

        if (role === 'provider' && (!serviceCategory || !aadharImage)) {
            Alert.alert('Error', 'Providers must provide category and Aadhar card');
            return;
        }

        setLoading(true);

        const formData = new FormData();
        formData.append('name', name);
        formData.append('phone', phone);
        formData.append('password', password);
        formData.append('role', role);
        formData.append('city', city);

        if (role === 'provider') {
            formData.append('serviceCategory', serviceCategory);
            formData.append('aadhar', {
                uri: aadharImage.uri,
                name: 'aadhar.jpg',
                type: 'image/jpeg',
            } as any);
        }

        try {
            await axios.post(`${API_URL}/auth/register`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            Alert.alert('Success', role === 'provider'
                ? 'Account created! Please wait for admin approval before logging in.'
                : 'Account created! Please login.');
            router.replace('/');
        } catch (err: any) {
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

                <TextInput
                    style={styles.input}
                    placeholder="Password *"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    placeholderTextColor="#888"
                />

                <TextInput
                    style={styles.input}
                    placeholder="City (e.g. Mumbai, Delhi) *"
                    value={city}
                    onChangeText={setCity}
                    placeholderTextColor="#888"
                />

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
                        <TextInput
                            style={styles.input}
                            placeholder="Service Category (e.g. Cleaning) *"
                            value={serviceCategory}
                            onChangeText={setServiceCategory}
                            placeholderTextColor="#888"
                        />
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

                <TouchableOpacity onPress={() => router.back()}>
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
    subtitle: {
        fontSize: 18,
        color: '#666',
        textAlign: 'center',
        marginBottom: 20,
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
    linkText: {
        color: Colors.light.brandBlue,
        textAlign: 'center',
        marginTop: 20,
        fontSize: 16,
    },
});
