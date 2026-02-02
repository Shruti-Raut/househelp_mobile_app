import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/constants/theme';

export default function Settings() {
    const [user, setUser] = useState<any>(null);
    const [notifications, setNotifications] = useState(true);
    const router = useRouter();

    useEffect(() => {
        loadUser();
    }, []);

    const loadUser = async () => {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) setUser(JSON.parse(userStr));
    };

    const handleLogout = async () => {
        await AsyncStorage.clear();
        router.replace('/');
    };

    return (
        <ScrollView style={styles.container}>
            {/* Blue Header Section */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <View style={styles.profileInfo}>
                    <View style={styles.avatar}>
                        <Ionicons name="person" size={40} color={Colors.light.brandBlue} />
                    </View>
                    <Text style={styles.userName}>{user?.name || 'Customer'}</Text>
                    <Text style={styles.userPhone}>{user?.phone || 'No phone'}</Text>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Account Settings</Text>

                <TouchableOpacity style={styles.menuItem} onPress={() => Alert.alert('Profile', `Name: ${user?.name}\nPhone: ${user?.phone}`)}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="person-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>View Profile</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/customer/history')}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="receipt-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Past Orders</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="location-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Saved Addresses</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>App Settings</Text>

                <View style={styles.menuItem}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="notifications-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Notifications</Text>
                    </View>
                    <Switch
                        value={notifications}
                        onValueChange={setNotifications}
                        trackColor={{ true: Colors.light.brandBlue }}
                    />
                </View>

                <TouchableOpacity style={styles.menuItem}>
                    <View style={styles.menuLabel}>
                        <MaterialCommunityIcons name="brightness-6" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Dark Mode</Text>
                    </View>
                    <Text style={styles.menuValue}>System</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>More</Text>

                <TouchableOpacity style={styles.menuItem}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="help-circle-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Help & Support</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="log-out-outline" size={20} color="#f44336" />
                        <Text style={[styles.menuText, { color: '#f44336' }]}>Logout</Text>
                    </View>
                </TouchableOpacity>
            </View>

            <Text style={styles.versionText}>App Version 1.0.0</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.brandBeige,
    },
    header: {
        backgroundColor: Colors.light.brandBlue,
        paddingTop: 60,
        paddingBottom: 40,
        paddingHorizontal: 20,
        alignItems: 'center',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    profileInfo: {
        alignItems: 'center',
    },
    userName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
    },
    userPhone: {
        fontSize: 14,
        color: '#rgba(255,255,255,0.7)',
        marginTop: 4,
    },
    section: {
        marginTop: 25,
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#999',
        marginBottom: 15,
        textTransform: 'uppercase',
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f1f1',
    },
    menuLabel: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuText: {
        fontSize: 16,
        color: '#333',
        marginLeft: 15,
        fontWeight: '500',
    },
    menuValue: {
        fontSize: 14,
        color: '#999',
    },
    versionText: {
        textAlign: 'center',
        marginTop: 30,
        marginBottom: 50,
        color: '#bbb',
        fontSize: 12,
    },
});
