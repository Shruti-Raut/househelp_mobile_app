import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export interface Booking {
    _id: string;
    date: string;
    timeSlot: string;
    service: { name: string };
    status: string;
}

/**
 * Parses a date string (YYYY-MM-DD) and a time slot string (e.g., "10:00 AM - 12:00 PM")
 * into actual Date objects for start and end.
 */
export function parseBookingTimes(dateStr: string, slotStr: string): { start: Date; end: Date } | null {
    try {
        const [year, month, day] = dateStr.split('-').map(Number);
        
        const parseTime = (timePart: string) => {
            const match = timePart.trim().match(/(\d+):(\d+)\s*(AM|PM)/i);
            if (!match) return null;
            
            let hours = parseInt(match[1]);
            const minutes = parseInt(match[2]);
            const ampm = match[3].toUpperCase();
            
            if (ampm === 'PM' && hours < 12) hours += 12;
            if (ampm === 'AM' && hours === 12) hours = 0;
            
            return new Date(year, month - 1, day, hours, minutes);
        };

        const parts = slotStr.split('-');
        if (parts.length < 2) return null;

        const start = parseTime(parts[0]);
        const end = parseTime(parts[1]);

        if (!start || !end) return null;
        return { start, end };
    } catch (e) {
        console.warn('Failed to parse booking times:', e);
        return null;
    }
}

/**
 * Schedules local notifications for a booking.
 * 10 minutes before start and 10 minutes before end.
 */
export async function scheduleBookingAlarms(booking: Booking) {
    if (booking.status === 'cancelled' || booking.status === 'completed') {
        await cancelBookingAlarms(booking._id);
        return;
    }

    const times = parseBookingTimes(booking.date, booking.timeSlot);
    if (!times) return;

    const now = new Date();

    // Notification 1: 10 mins before start
    const startAlertTime = new Date(times.start.getTime() - 10 * 60 * 1000);
    if (startAlertTime > now) {
        await scheduleLocalAlarm(
            `${booking._id}_start`,
            `Upcoming Service: ${booking.service.name}`,
            `Reminder: Your service starts in 10 minutes at ${booking.timeSlot.split('-')[0].trim()}.`,
            startAlertTime
        );
    }

    // Notification 2: 10 mins before end
    const endAlertTime = new Date(times.end.getTime() - 10 * 60 * 1000);
    if (endAlertTime > now) {
        await scheduleLocalAlarm(
            `${booking._id}_end`,
            `Service Ending Soon: ${booking.service.name}`,
            `Reminder: 10 minutes remaining in your service slot.`,
            endAlertTime
        );
    }
}

/**
 * Cancels all scheduled alarms for a specific booking.
 */
export async function cancelBookingAlarms(bookingId: string) {
    // Expo doesn't have a direct "cancel by prefix" but we can track IDs or just blindly try a few
    await Notifications.dismissNotificationAsync(`${bookingId}_start`);
    await Notifications.dismissNotificationAsync(`${bookingId}_end`);
    await Notifications.cancelScheduledNotificationAsync(`${bookingId}_start`);
    await Notifications.cancelScheduledNotificationAsync(`${bookingId}_end`);
}

// Configure notification channel for Android (High Importance for the buzzer)
if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('service-alerts', {
        name: 'Service Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC || 1,
        bypassDnd: true,
    });
}

async function scheduleLocalAlarm(id: string, title: string, body: string, triggerDate: Date) {
    try {
        const now = Date.now();
        const triggerTime = triggerDate.getTime();
        const seconds = Math.floor((triggerTime - now) / 1000);

        console.log(`[Alarm Log] ID: ${id}, Now: ${new Date(now).toLocaleString()}, Trigger: ${triggerDate.toLocaleString()}, Diff: ${seconds}s`);

        if (seconds <= 2) {
            console.log(`[Alarm] Skipping "${id}" because it is in the past or too close (${seconds}s).`);
            return;
        }

        // First cancel any existing ones for this ID
        await Notifications.cancelScheduledNotificationAsync(id);

        await Notifications.scheduleNotificationAsync({
            identifier: id,
            content: {
                title,
                body,
                sound: true,
                vibrate: [0, 250, 250, 250],
                priority: Notifications.AndroidNotificationPriority.MAX,
                data: { id },
            },
            trigger: { 
                type: 'timeInterval', // Explicit type is safer in SDK 53
                seconds: seconds,
                repeats: false,
                channelId: 'service-alerts' 
            } as any,
        });
        console.log(`[Alarm] Successfully scheduled "${id}" in ${seconds}s`);
    } catch (err) {
        console.warn(`[Alarm] Failed to schedule "${id}":`, err);
    }
}
