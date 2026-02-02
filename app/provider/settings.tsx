import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/constants/theme';

export default function ProviderSettings() {
    const [user, setUser] = useState<any>(null);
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
                        <FontAwesome5 name="user-tie" size={40} color={Colors.light.brandBlue} />
                    </View>
                    <Text style={styles.userName}>{user?.name || 'Service Provider'}</Text>
                    <View style={styles.badgeRow}>
                        <View style={styles.verifiedBadge}>
                            <Ionicons name="checkmark-circle" size={12} color="#fff" />
                            <Text style={styles.badgeText}>Verified Professional</Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Stats Overview in Settings */}
            <View style={styles.statsOverview}>
                <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Points</Text>
                    <Text style={styles.statValue}>{user?.points || 0}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Gifts</Text>
                    <Text style={styles.statValue}>{user?.gifts?.length || 0}</Text>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Business Settings</Text>

                <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/provider/history')}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="receipt-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Past Orders</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem} onPress={() => Alert.alert('Coming Soon', 'This feature is under development.')}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="wallet-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Payout Settings</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.menuItem}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="document-text-outline" size={20} color={Colors.light.brandBlue} />
                        <Text style={styles.menuText}>Identity Verification (Aadhar)</Text>
                    </View>
                    <Text style={styles.menuValue}>Approved</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Rewards & Gifts</Text>
                {user?.gifts && user.gifts.length > 0 ? (
                    user.gifts.map((gift: string, idx: number) => (
                        <View key={idx} style={styles.giftCard}>
                            <MaterialCommunityIcons name="gift" size={24} color="#FFD700" />
                            <View style={styles.giftInfo}>
                                <Text style={styles.giftName}>{gift}</Text>
                                <Text style={styles.giftDesc}>Redeemable at authorized stores</Text>
                            </View>
                        </View>
                    ))
                ) : (
                    <Text style={styles.emptyText}>Earn points by completing bookings with 4+ star ratings to unlock gifts!</Text>
                )}
            </View>

            <View style={styles.section}>
                <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={handleLogout}>
                    <View style={styles.menuLabel}>
                        <Ionicons name="log-out-outline" size={20} color="#f44336" />
                        <Text style={[styles.menuText, { color: '#f44336' }]}>Logout</Text>
                    </View>
                </TouchableOpacity>
            </View>

            <Text style={styles.versionText}>Househelp Partner v1.0.0</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F7F8',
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
    badgeRow: {
        marginTop: 5,
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.light.brandGreen,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    statsOverview: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginHorizontal: 20,
        marginTop: -30,
        borderRadius: 15,
        paddingVertical: 20,
        elevation: 5,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: '#eee',
    },
    statLabel: {
        fontSize: 12,
        color: '#999',
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.light.brandBlue,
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
        color: Colors.light.brandGreen,
        fontWeight: 'bold',
    },
    giftCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFDE7',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#FFE082',
    },
    giftInfo: {
        marginLeft: 15,
    },
    giftName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#5D4037',
    },
    giftDesc: {
        fontSize: 11,
        color: '#8D6E63',
        marginTop: 2,
    },
    emptyText: {
        fontSize: 13,
        color: '#999',
        lineHeight: 18,
        textAlign: 'center',
        paddingVertical: 10,
    },
    versionText: {
        textAlign: 'center',
        marginTop: 30,
        marginBottom: 50,
        color: '#bbb',
        fontSize: 12,
    },
});
