import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import axios from 'axios';
import CONFIG from '../../constants/Config';

const API_URL = CONFIG.API_URL;

const RegisterScreen = ({ navigation }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('customer');

    const handleRegister = async () => {
        try {
            await axios.post(`${API_URL}/auth/register`, { name, phone, password, role });
            Alert.alert('Success', 'Registration completed. Please login.');
            navigation.navigate('Login');
        } catch (err) {
            Alert.alert('Error', 'Registration failed');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Create Account</Text>
            <TextInput style={styles.input} placeholder="Full Name" value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="Phone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />

            <View style={styles.roleContainer}>
                <TouchableOpacity
                    style={[styles.roleButton, role === 'customer' && styles.activeRole]}
                    onPress={() => setRole('customer')}
                >
                    <Text>Customer</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.roleButton, role === 'provider' && styles.activeRole]}
                    onPress={() => setRole('provider')}
                >
                    <Text>Provider</Text>
                </TouchableOpacity>
            </View>

            <Button title="Register" onPress={handleRegister} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 20 },
    title: { fontSize: 24, marginBottom: 20, textAlign: 'center' },
    input: { borderWidth: 1, borderColor: '#ccc', padding: 10, marginBottom: 15, borderRadius: 5 },
    roleContainer: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 },
    roleButton: { padding: 10, borderWidth: 1, borderRadius: 5, borderColor: '#ccc' },
    activeRole: { backgroundColor: '#ddd' }
});

export default RegisterScreen;
