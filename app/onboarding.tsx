import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { celebrate } from '@/lib/celebration';
import { HabitType, addHabit, setOnboarded, startChallenge } from '@/lib/habits-store';

type Preset = {
  name: string;
  emoji: string;
  type: HabitType;
  target?: number;
  unit?: string;
};

const PRESETS: Preset[] = [
  { name: 'Drink water', emoji: '💧', type: 'volume', target: 8, unit: 'glasses' },
  { name: 'Read 10 minutes', emoji: '📖', type: 'check' },
  { name: 'Stretch', emoji: '🧘', type: 'check' },
  { name: 'Walk', emoji: '🚶', type: 'volume', target: 3, unit: 'walks' },
  { name: 'Meditate', emoji: '🧠', type: 'check' },
  { name: 'No phone in bed', emoji: '😴', type: 'check' },
];

const STEPS = [
  {
    emoji: '➕',
    title: 'Create a habit',
    body: 'Pick a daily check (done / not done) or a volume target like 8 glasses of water.',
  },
  {
    emoji: '✅',
    title: 'Track it & feel it',
    body: 'Tap to log. Every check-in fires a little celebration — sound, buzz, confetti.',
  },
  {
    emoji: '🏆',
    title: 'Hit milestones',
    body: 'Commit to a kickstart challenge. Finish the streak, claim the reward.',
  },
  {
    emoji: '📊',
    title: 'Watch progress',
    body: 'See streaks, weekly consistency, and a 30-day heatmap per habit.',
  },
  {
    emoji: '🔔',
    title: 'Get reminded',
    body: 'Set your own reminder times per habit so the app knocks when it helps.',
  },
];

export default function OnboardingScreen() {
  const c = useTheme();

  const [step, setStep] = useState<'welcome' | 'how' | 'pick' | 'commit'>('welcome');
  const [picked, setPicked] = useState<Preset | null>(null);

  const goTodayDone = () => {
    setOnboarded(true);
    router.replace('/(tabs)');
  };

  const finish = (commit: boolean) => {
    if (!picked) return;
    const created = addHabit({
      name: picked.name,
      emoji: picked.emoji,
      type: picked.type,
      target: picked.target,
      unit: picked.unit,
    });
    if (commit && created) {
      startChallenge(created.id, 3);
      celebrate({ kind: 'big', emoji: '🎯', message: '3-day challenge on!' });
    } else {
      celebrate({ kind: 'tick', emoji: picked.emoji });
    }
    setOnboarded(true);
    setTimeout(() => router.replace('/(tabs)'), commit ? 600 : 300);
  };

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll}>
          {step === 'welcome' ? (
            <View style={styles.welcome}>
              <ThemedText style={styles.bigEmoji}>✨</ThemedText>
              <ThemedText type="title" style={styles.center}>
                Tiny wins, every day.
              </ThemedText>
              <ThemedText style={[styles.lead, { color: c.subtle }]}>
                Pick one habit. Tap to log it. Build a streak that feels great.
              </ThemedText>
              <Pressable
                onPress={() => setStep('how')}
                style={[styles.primaryBtn, { backgroundColor: c.tint }]}>
                <ThemedText style={[styles.primaryText, { color: c.onTint }]}>
                  Let&apos;s go →
                </ThemedText>
              </Pressable>
              <Pressable onPress={goTodayDone}>
                <ThemedText style={[styles.skip, { color: c.subtle }]}>Skip for now</ThemedText>
              </Pressable>
            </View>
          ) : null}

          {step === 'how' ? (
            <View style={styles.section}>
              <ThemedText type="title">How it works</ThemedText>
              <ThemedText style={[styles.lead, { color: c.subtle }]}>
                Five seconds, then you&apos;re in.
              </ThemedText>
              <View style={styles.steps}>
                {STEPS.map((s) => (
                  <View
                    key={s.title}
                    style={[styles.stepRow, { borderColor: c.border, backgroundColor: c.card }]}>
                    <ThemedText style={styles.stepEmoji}>{s.emoji}</ThemedText>
                    <View style={styles.flex}>
                      <ThemedText type="defaultSemiBold">{s.title}</ThemedText>
                      <ThemedText style={[styles.stepBody, { color: c.subtle }]}>
                        {s.body}
                      </ThemedText>
                    </View>
                  </View>
                ))}
              </View>
              <Pressable
                onPress={() => setStep('pick')}
                style={[styles.primaryBtn, { backgroundColor: c.tint }]}>
                <ThemedText style={[styles.primaryText, { color: c.onTint }]}>
                  Got it →
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {step === 'pick' ? (
            <View style={styles.section}>
              <ThemedText type="title">Pick a starter habit</ThemedText>
              <ThemedText style={[styles.lead, { color: c.subtle }]}>
                You can add more later.
              </ThemedText>
              <View style={styles.grid}>
                {PRESETS.map((p) => {
                  const active = picked?.name === p.name;
                  return (
                    <Pressable
                      key={p.name}
                      onPress={() => setPicked(p)}
                      style={[
                        styles.presetCard,
                        { borderColor: c.border, backgroundColor: c.card },
                        active && { borderColor: c.tint, backgroundColor: c.tint + '1f' },
                      ]}>
                      <ThemedText style={styles.presetEmoji}>{p.emoji}</ThemedText>
                      <ThemedText type="defaultSemiBold" style={styles.center} numberOfLines={1}>
                        {p.name}
                      </ThemedText>
                      <ThemedText style={[styles.presetHint, { color: c.subtle }]}>
                        {p.type === 'volume' ? `${p.target} ${p.unit}/day` : 'Daily check'}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                onPress={() => setStep('commit')}
                disabled={!picked}
                style={[styles.primaryBtn, { backgroundColor: c.tint, opacity: picked ? 1 : 0.4 }]}>
                <ThemedText style={[styles.primaryText, { color: c.onTint }]}>
                  Continue →
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {step === 'commit' && picked ? (
            <View style={styles.section}>
              <ThemedText type="title">Commit to 3 days?</ThemedText>
              <ThemedText style={[styles.lead, { color: c.subtle }]}>
                Most habits stick after a few wins in a row. We&apos;ll celebrate every check-in,
                and crown you on day 3.
              </ThemedText>
              <View
                style={[styles.commitCard, { borderColor: c.tint, backgroundColor: c.tint + '14' }]}>
                <ThemedText style={styles.commitEmoji}>{picked.emoji}</ThemedText>
                <ThemedText type="defaultSemiBold">{picked.name}</ThemedText>
                <ThemedText style={[styles.commitHint, { color: c.subtle }]}>
                  3-day challenge
                </ThemedText>
              </View>
              <Pressable
                onPress={() => finish(true)}
                style={[styles.primaryBtn, { backgroundColor: c.tint }]}>
                <ThemedText style={[styles.primaryText, { color: c.onTint }]}>
                  Start the 3-day challenge 🚀
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => finish(false)}>
                <ThemedText style={[styles.skip, { color: c.subtle }]}>
                  Just add the habit, no challenge
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 24, gap: 16, flexGrow: 1 },
  welcome: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 48,
  },
  bigEmoji: { fontSize: 80 },
  center: { textAlign: 'center' },
  lead: { textAlign: 'center', fontSize: 16, lineHeight: 22 },
  section: { gap: 14 },
  steps: { gap: 10 },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  stepEmoji: { fontSize: 28 },
  stepBody: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginTop: 8,
  },
  primaryText: { fontWeight: '700', fontSize: 16 },
  skip: { textAlign: 'center', fontSize: 14, padding: 12, textDecorationLine: 'underline' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  presetCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  presetEmoji: { fontSize: 32 },
  presetHint: { fontSize: 12 },
  commitCard: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  commitEmoji: { fontSize: 56 },
  commitHint: { fontSize: 13 },
});
