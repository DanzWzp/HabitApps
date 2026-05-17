import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { celebrate } from '@/lib/celebration';
import {
  Habit,
  loadHabits,
  setHabitReminders,
  updateSettings,
  useHabitsStore,
} from '@/lib/habits-store';
import {
  cancelAll,
  getNotificationPermission,
  previewReminder,
  requestNotificationPermission,
  scheduleAllReminders,
} from '@/lib/notifications';

function normalizeTime(raw: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const hh = String(Math.min(23, Math.max(0, Number(m[1])))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(m[2])))).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function SettingsScreen() {
  const { settings, habits } = useHabitsStore();
  const c = useTheme();

  const [permission, setPermission] = useState(getNotificationPermission());

  useEffect(() => {
    loadHabits();
  }, []);

  useEffect(() => {
    if (settings.notificationsEnabled && permission === 'granted') {
      scheduleAllReminders();
    } else {
      cancelAll();
    }
    return () => cancelAll();
  }, [settings.notificationsEnabled, permission, habits]);

  const onToggleNotifications = async (value: boolean) => {
    if (value) {
      let p = permission;
      if (p !== 'granted') {
        p = await requestNotificationPermission();
        setPermission(p);
      }
      if (p !== 'granted') {
        updateSettings({ notificationsEnabled: false });
        return;
      }
      updateSettings({ notificationsEnabled: true });
      celebrate({ kind: 'tick', emoji: '🔔', message: 'Reminders on' });
    } else {
      updateSettings({ notificationsEnabled: false });
    }
  };

  const notifReady = permission === 'granted' && settings.notificationsEnabled;

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <ThemedText type="title">Settings</ThemedText>
            <ThemedText style={{ color: c.subtle }}>Tune your reward loop.</ThemedText>
          </View>

          <View style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
            <Row
              label="Sound"
              hint="Chime on every check-in."
              value={settings.soundEnabled}
              onChange={(v) => updateSettings({ soundEnabled: v })}
              c={c}
            />
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <Row
              label="Haptics"
              hint="Buzz on every check-in."
              value={settings.hapticsEnabled}
              onChange={(v) => updateSettings({ hapticsEnabled: v })}
              c={c}
            />
          </View>

          <View style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
            <Row
              label="Daily reminders"
              hint={
                permission === 'unsupported'
                  ? 'Not supported on this device.'
                  : permission === 'denied'
                    ? 'Browser blocked notifications.'
                    : 'Per-habit nudges at the times you set.'
              }
              value={notifReady}
              onChange={onToggleNotifications}
              c={c}
              disabled={permission === 'unsupported' || permission === 'denied'}
            />
          </View>

          {notifReady ? (
            <View style={styles.section}>
              <ThemedText type="defaultSemiBold">Reminder times per habit</ThemedText>
              {habits.length === 0 ? (
                <ThemedText style={{ color: c.subtle }}>Add a habit first.</ThemedText>
              ) : (
                habits.map((h) => (
                  <HabitReminderCard key={h.id} habit={h} c={c} />
                ))
              )}
            </View>
          ) : null}

          <Pressable
            onPress={() => router.push('/dev')}
            style={[styles.devBtn, { borderColor: c.border, backgroundColor: c.card }]}>
            <ThemedText type="defaultSemiBold">🛠️  Developer tools</ThemedText>
            <ThemedText style={[styles.devHint, { color: c.subtle }]}>
              Simulate challenge days, trigger rewards, reset data
            </ThemedText>
          </Pressable>

          <View style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
            <ThemedText type="defaultSemiBold">About reminders</ThemedText>
            <ThemedText style={[styles.body, { color: c.subtle }]}>
              In Chrome, reminders fire while this tab is open. To get them after closing the tab,
              install the app to your desktop or wire a service worker later.
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function HabitReminderCard({ habit, c }: { habit: Habit; c: ReturnType<typeof useTheme> }) {
  const [draft, setDraft] = useState('');
  const reminders = habit.reminders ?? [];

  const add = () => {
    const norm = normalizeTime(draft);
    if (!norm) return;
    if (reminders.includes(norm)) {
      setDraft('');
      return;
    }
    setHabitReminders(habit.id, [...reminders, norm]);
    setDraft('');
  };

  const remove = (t: string) => {
    setHabitReminders(
      habit.id,
      reminders.filter((x) => x !== t),
    );
  };

  return (
    <View style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
      <View style={styles.habitHead}>
        <ThemedText style={styles.emoji}>{habit.emoji}</ThemedText>
        <ThemedText type="defaultSemiBold" style={styles.flex} numberOfLines={1}>
          {habit.name}
        </ThemedText>
      </View>
      {reminders.length > 0 ? (
        <View style={styles.timeList}>
          {reminders.map((t) => (
            <View
              key={t}
              style={[styles.timeChip, { borderColor: c.tint, backgroundColor: c.tint + '1f' }]}>
              <ThemedText style={[styles.timeText, { color: c.tint }]}>{t}</ThemedText>
              <Pressable onPress={() => remove(t)} hitSlop={8}>
                <ThemedText style={[styles.timeRemove, { color: c.tint }]}>✕</ThemedText>
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <ThemedText style={[styles.noTimes, { color: c.subtle }]}>
          No reminders yet.
        </ThemedText>
      )}
      <View style={styles.timeAdd}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="HH:MM (24h, e.g. 14:30)"
          placeholderTextColor={c.subtle}
          style={[styles.input, { borderColor: c.border, color: c.text }]}
          onSubmitEditing={add}
        />
        <Pressable onPress={add} style={[styles.smallBtn, { backgroundColor: c.tint }]}>
          <ThemedText style={[styles.smallBtnText, { color: c.onTint }]}>Add</ThemedText>
        </Pressable>
      </View>
      <Pressable
        onPress={() => previewReminder(habit.name, habit.emoji)}
        style={[styles.previewBtn, { borderColor: c.tint }]}>
        <ThemedText style={[styles.previewText, { color: c.tint }]}>Test this reminder</ThemedText>
      </Pressable>
    </View>
  );
}

function Row({
  label,
  hint,
  value,
  onChange,
  c,
  disabled,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
  c: ReturnType<typeof useTheme>;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <ThemedText type="defaultSemiBold">{label}</ThemedText>
        <ThemedText style={[styles.hint, { color: c.subtle }]}>{hint}</ThemedText>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: c.tint, false: c.subtle }}
        thumbColor="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  header: { paddingHorizontal: 4, paddingTop: 4, gap: 4 },
  section: { gap: 10 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1 },
  hint: { fontSize: 13, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth },
  body: { fontSize: 13, lineHeight: 18 },
  habitHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emoji: { fontSize: 20 },
  timeList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  timeText: { fontSize: 14, fontWeight: '700' },
  timeRemove: { fontSize: 14, fontWeight: '700' },
  noTimes: { fontSize: 13 },
  timeAdd: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  smallBtn: {
    paddingHorizontal: 16,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: { fontWeight: '700' },
  previewBtn: {
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  previewText: { fontSize: 14, fontWeight: '700' },
  devBtn: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 4 },
  devHint: { fontSize: 12 },
});
