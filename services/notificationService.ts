import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CONFIG from '../constants/Config';

const API_URL = CONFIG.API_URL.endsWith('/') ? CONFIG.API_URL.slice(0, -1) : CONFIG.API_URL;

export async function registerForPushNotificationsAsync() {
  let token;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification: Permission not granted');
        return;
      }

      const Constants = require('expo-constants').default;
      const isExpoGo = Constants.appOwnership === 'expo';

      if (isExpoGo) {
        console.log('[PushToken] Skipping push token registration in Expo Go (Remote notifications not supported)');
        return;
      }

      console.log(`[PushToken] Requesting token with Project ID: ${CONFIG.PROJECT_ID}`);
      try {
        token = (await Notifications.getExpoPushTokenAsync({
          projectId: CONFIG.PROJECT_ID || undefined,
        })).data;
        console.log('Expo Push Token:', token);
      } catch (tokenErr: any) {
        console.error('[PushToken] Error retrieving token:', tokenErr.message);
      }
    } else {
      console.log('Must use physical device for Push Notifications or use Development Build');
    }
  } catch (err: any) {
    console.error('[PushToken] Global error in registerForPushNotificationsAsync:', err.message);
  }

  return token;
}

export async function updatePushTokenOnBackend(token: string) {
  try {
    const authToken = await AsyncStorage.getItem('token');
    if (!authToken) return;

    await axios.patch(`${API_URL}/auth/push-token`, { pushToken: token }, {
      headers: {
        Authorization: `Bearer ${authToken}`
      }
    });
    console.log('Push token updated on backend');
  } catch (error) {
    console.error('Failed to update push token on backend:', error);
  }
}

export function setupNotificationHandlers() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
