import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useColorScheme } from '@/hooks/use-color-scheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Image, StyleSheet } from 'react-native';
import Animated, { FadeInUp, BounceIn } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';
import React, { useEffect, useState } from 'react';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<string>('index');

  useEffect(() => {
    const prepare = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        const userStr = await AsyncStorage.getItem('user');
        
        if (token && userStr) {
          const user = JSON.parse(userStr);
          if (user.role === 'customer') {
            setInitialRoute('customer/index');
          } else if (user.role === 'provider') {
            setInitialRoute('provider/index');
          }
        }
      } catch (e) {
        console.warn(e);
      } finally {
        // Wait a bit to show splash screen
        setTimeout(() => setIsReady(true), 2000);
      }
    };

    prepare();
  }, []);

  if (!isReady) {
    return (
      <View style={styles.splashContainer}>
        <Animated.View entering={BounceIn.duration(1500)} style={styles.logoWrapper}>
          <Image
            source={require('@/assets/images/NEATO.png')}
            style={styles.splashLogo}
            resizeMode="contain"
          />
        </Animated.View>
        <Animated.Text 
            entering={FadeInUp.delay(500)} 
            style={styles.splashTitle}
        >
            NEATO
        </Animated.Text>
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }} initialRouteName={initialRoute as any}>
        <Stack.Screen name="index" />
        <Stack.Screen name="register" />
        <Stack.Screen name="customer/index" />
        <Stack.Screen name="provider/index" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.light.brandBeige,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoWrapper: {
    width: 200,
    height: 200,
  },
  splashLogo: {
    width: '100%',
    height: '100%',
  },
  splashTitle: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.light.brandBlue,
    marginTop: 20,
    letterSpacing: 4,
  }
});
