import { Platform } from 'react-native';

import { getHabitsSnapshot, isDoneToday } from '@/lib/habits-store';

type Permission = 'granted' | 'denied' | 'default' | 'unsupported';

const timers = new Set<ReturnType<typeof setTimeout>>();

function isWebSupported() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): Permission {
  if (!isWebSupported()) return 'unsupported';
  return (window as any).Notification.permission as Permission;
}

export async function requestNotificationPermission(): Promise<Permission> {
  if (!isWebSupported()) return 'unsupported';
  try {
    const result = await (window as any).Notification.requestPermission();
    return result as Permission;
  } catch {
    return 'denied';
  }
}

export function sendNotification(title: string, body: string, tag = 'habits-reminder') {
  if (!isWebSupported()) return;
  if (getNotificationPermission() !== 'granted') return;
  try {
    new (window as any).Notification(title, { body, icon: '/favicon.png', tag });
  } catch {}
}

function parseTime(time: string): { hours: number; minutes: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hours = Math.min(23, Math.max(0, Number(m[1])));
  const minutes = Math.min(59, Math.max(0, Number(m[2])));
  return { hours, minutes };
}

function habitMessage(name: string, emoji: string, done: boolean) {
  if (done) {
    return {
      title: `${name} ${emoji} — already done ✅`,
      body: 'Nice, you stayed ahead of it. Keep the streak alive.',
    };
  }
  return {
    title: `Time for ${name} ${emoji}`,
    body: 'A quick tap and today is logged.',
  };
}

export function cancelAll() {
  timers.forEach(clearTimeout);
  timers.clear();
}

export function scheduleAllReminders() {
  cancelAll();
  if (!isWebSupported()) return;
  if (getNotificationPermission() !== 'granted') return;

  const { habits, settings } = getHabitsSnapshot();
  if (!settings.notificationsEnabled) return;

  const now = new Date();
  for (const habit of habits) {
    for (const time of habit.reminders ?? []) {
      const parsed = parseTime(time);
      if (!parsed) continue;
      const target = new Date(now);
      target.setHours(parsed.hours, parsed.minutes, 0, 0);
      if (target.getTime() <= now.getTime()) continue;
      const delay = target.getTime() - now.getTime();
      const habitId = habit.id;
      const name = habit.name;
      const emoji = habit.emoji;
      const t = setTimeout(() => {
        const msg = habitMessage(name, emoji, isDoneToday(habitId));
        sendNotification(msg.title, msg.body, `habit-${habitId}-${time}`);
        timers.delete(t);
      }, delay);
      timers.add(t);
    }
  }

  // Re-arm just after midnight for the next day's reminders
  const midnight = new Date(now);
  midnight.setHours(24, 0, 30, 0);
  const t = setTimeout(() => {
    timers.delete(t);
    scheduleAllReminders();
  }, midnight.getTime() - now.getTime());
  timers.add(t);
}

export function previewReminder(name: string, emoji: string) {
  sendNotification(`Time for ${name} ${emoji}`, 'This is how a reminder will look.', 'preview');
}
