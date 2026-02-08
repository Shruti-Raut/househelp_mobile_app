import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInUp, FadeInDown, BounceIn } from 'react-native-reanimated';
import { registerForPushNotificationsAsync, updatePushTokenOnBackend } from '@/services/notificationService';

import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;

export default function LoginScreen() {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const router = useRouter();

    React.useEffect(() => {
        const checkSession = async () => {
            try {
                const token = await AsyncStorage.getItem('token');
                const userStr = await AsyncStorage.getItem('user');
                
                if (token && userStr) {
                    const user = JSON.parse(userStr);
                    if (user.role === 'customer') {
                        router.replace('/customer' as any);
                    } else if (user.role === 'provider') {
                        router.replace('/provider' as any);
                    }
                }
            } catch (err) {
                console.error('Session check error:', err);
            } finally {
                setCheckingSession(false);
            }
        };
        checkSession();
    }, []);


    const handleLogin = async () => {
        if (!phone || !password) return Alert.alert('Error', 'Please fill all fields');
        setLoading(true);
        try {
            const res = await axios.post(`${API_URL}/auth/login`, { phone, password });
            const { token, user } = res.data;
            await AsyncStorage.setItem('token', token);
            await AsyncStorage.setItem('user', JSON.stringify(user));

            if (user.role === 'customer') {
                router.replace('/customer' as any);
            } else if (user.role === 'provider') {
                router.replace('/provider' as any);
            }

            // Register for push notifications
            try {
                const pushToken = await registerForPushNotificationsAsync();
                if (pushToken) {
                    await updatePushTokenOnBackend(pushToken);
                }
            } catch (notifErr) {
                console.warn('Notification registration failed:', notifErr);
            }

        } catch (err: any) {
            Alert.alert('Login Failed', err.response?.data?.message || 'Invalid credentials');
        } finally {
            setLoading(false);
        }
    };

    if (checkingSession) {

        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={Colors.light.brandBlue} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Animated.View entering={FadeInUp.duration(1000)} style={styles.card}>
                <Animated.Image 
                    entering={BounceIn.delay(500)}
                    source={require('@/assets/images/NEATO.png')} 
                    style={styles.logo} 
                    resizeMode="contain"
                />
                <Animated.Text entering={FadeInDown.delay(700)} style={styles.title}>Welcome Back</Animated.Text>
                <Animated.Text entering={FadeInDown.delay(900)} style={styles.subtitle}>
                    Login with your phone & password
                </Animated.Text>

                <TextInput
                    style={styles.input}
                    placeholder="Phone Number"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholderTextColor="#888"
                />

                <View style={styles.passwordContainer}>
                    <TextInput
                        style={styles.passwordInput}
                        placeholder="Password"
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

                <TouchableOpacity 
                    style={styles.button} 
                    onPress={handleLogin} 
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={Colors.light.brandBeige} />
                    ) : (
                        <Text style={styles.buttonText}>Login</Text>
                    )}
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push('/register')}>
                    <Text style={styles.linkText}>Don't have an account? Register</Text>
                </TouchableOpacity>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
        width: 120,
        height: 120,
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
        marginBottom: 30,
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
        marginBottom: 20,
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
