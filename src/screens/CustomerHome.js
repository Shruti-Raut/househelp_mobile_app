import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import axios from 'axios';
import CONFIG from '../../constants/Config';

const API_URL = CONFIG.API_URL;

const CustomerHome = ({ navigation }) => {
    const [serviceType, setServiceType] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');

    const handleBooking = async () => {
        try {
            const token = ''; // In real app, get from storage
            await axios.post(`${API_URL}/bookings`,
                { serviceType, date, time },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            Alert.alert('Success', 'Booking created successfully');
        } catch (err) {
            Alert.alert('Error', 'Failed to create booking');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Book a Service</Text>
            <TextInput style={styles.input} placeholder="Service (e.g. Cleaning)" value={serviceType} onChangeText={setServiceType} />
            <TextInput style={styles.input} placeholder="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
            <TextInput style={styles.input} placeholder="Time (HH:MM)" value={time} onChangeText={setTime} />
            <Button title="Create Booking" onPress={handleBooking} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, paddingTop: 50 },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
    input: { borderWidth: 1, borderColor: '#ccc', padding: 10, marginBottom: 15, borderRadius: 5 }
});

export default CustomerHome;
