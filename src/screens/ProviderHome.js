import React, { useState, useEffect } from 'react';
import { View, Text, Button, StyleSheet, FlatList, Alert } from 'react-native';
import axios from 'axios';
import CONFIG from '../../constants/Config';

const API_URL = CONFIG.API_URL;

const ProviderHome = ({ navigation }) => {
    const [bookings, setBookings] = useState([]);

    useEffect(() => {
        fetchPending();
    }, []);

    const fetchPending = async () => {
        try {
            const token = ''; // In real app, get from storage
            const res = await axios.get(`${API_URL}/bookings/pending`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setBookings(res.data);
        } catch (err) {
            console.log('Fetch error', err);
        }
    };

    const handleApprove = async (id) => {
        try {
            const token = ''; // In real app, get from storage
            await axios.patch(`${API_URL}/bookings/${id}/approve`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            Alert.alert('Success', 'Booking approved');
            fetchPending();
        } catch (err) {
            Alert.alert('Error', 'Approval failed');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Pending Bookings</Text>
            <FlatList
                data={bookings}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <Text>Service: {item.serviceType}</Text>
                        <Text>Customer: {item.customer?.name}</Text>
                        <Text>Date: {item.date} {item.time}</Text>
                        <Button title="Approve" onPress={() => handleApprove(item._id)} />
                    </View>
                )}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, paddingTop: 50 },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
    card: { padding: 15, borderWidth: 1, borderColor: '#ccc', borderRadius: 5, marginBottom: 15 }
});

export default ProviderHome;
