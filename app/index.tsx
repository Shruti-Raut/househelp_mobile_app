import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInUp, FadeInDown, BounceIn } from 'react-native-reanimated';

import CONFIG from '@/constants/Config';

const API_URL = CONFIG.API_URL;

export default function LoginScreen() {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleLogin = async () => {
        if (!phone || !password) {
            Alert.alert('Error', 'Please enter phone and password');
            return;
        }

        setLoading(true);
        try {
            console.log(`Attempting login at: ${API_URL}/auth/login`);
            const res = await axios.post(`${API_URL}/auth/login`, { phone, password });
            const { token, user } = res.data;
            console.log('Login successful');

            await AsyncStorage.setItem('token', token);
            await AsyncStorage.setItem('user', JSON.stringify(user));

            Alert.alert('Success', `Welcome back, ${user.name}!`);

            if (user.role === 'customer') {
                router.replace('/customer' as any);
            } else if (user.role === 'provider') {
                router.replace('/provider' as any);
            }
        } catch (err: any) {
            console.error('Login Error:', err);
            if (err.code) console.error('Error Code:', err.code);
            if (err.message) console.error('Error Message:', err.message);
            const msg = err.response?.data?.message || 'Invalid credentials';
            Alert.alert('Login Failed', `${msg} (${err.message})`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Animated.View entering={FadeInUp.duration(1000)} style={styles.card}>
                <Animated.Image
                    entering={BounceIn.delay(500)}
                    source={require('@/assets/images/NEATO.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
                <Animated.Text entering={FadeInDown.delay(800)} style={styles.title}>NEATO</Animated.Text>
                <Text style={styles.subtitle}>Welcome back!</Text>

                <TextInput
                    style={styles.input}
                    placeholder="Phone Number"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholderTextColor="#888"
                />

                <TextInput
                    style={styles.input}
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    placeholderTextColor="#888"
                />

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
