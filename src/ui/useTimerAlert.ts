import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { MeditationSession } from '../domain/types';
import type { Chime } from './chimes';

const identifier = 'moments-countdown-finish';

// A single pending alert belongs to the active countdown on this device.
export function useTimerAlert(session: MeditationSession | undefined, chime: Chime, enabled: boolean, ready: boolean) {
  const deadline = enabled && session?.mode === 'countdown' && session.state === 'active' && session.durationMinutes
    ? Date.parse(session.startedAt) + session.accumulatedPauseMs + session.durationMinutes * 60000
    : 0;
  const armed = useRef(0);
  const resumed = useRef(0);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') resumed.current = Date.now();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!ready) return;
    let obsolete = false;
    async function update() {
      if (obsolete) return;
      const expired = armed.current && armed.current <= Date.now();
      armed.current = 0;
      // Let the OS finish delivering an alert that has just become due.
      if (!expired) await Notifications.cancelScheduledNotificationAsync(identifier);
      if (obsolete || deadline <= Date.now()) return;

      const sound = 'timer_' + chime.toLowerCase() + '.wav';
      const channelId = 'finish-' + chime.toLowerCase();
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(channelId, {
          name: 'Meditation · ' + chime,
          importance: Notifications.AndroidImportance.HIGH,
          sound,
          enableVibrate: false,
        });
      }
      let permission = await Notifications.getPermissionsAsync();
      if (!obsolete && !permission.granted && permission.canAskAgain) {
        permission = await Notifications.requestPermissionsAsync();
      }
      if (obsolete || !permission.granted || deadline <= Date.now()) return;
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: { title: 'Moments', body: 'Your meditation is complete.', sound },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(deadline), channelId },
      });
      armed.current = deadline;
    }
    queue.current = queue.current.then(update).catch(() => {
      console.warn('Unable to schedule the meditation finish chime.');
    });
    return () => { obsolete = true; };
  }, [deadline, chime, ready]);

  // Foreground notifications are suppressed by default. Use the original full chime there.
  return () => armed.current === deadline && deadline > 0 &&
    (AppState.currentState !== 'active' || resumed.current >= deadline);
}
