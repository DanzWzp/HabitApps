import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { celebrate } from '@/lib/celebration';
import {
  Challenge,
  abandonChallenge,
  challengeProgress,
  claimChallenge,
  loadHabits,
  refreshChallengeStatuses,
  startChallenge,
  useHabitsStore,
} from '@/lib/habits-store';

const PRESET_DAYS = [3, 7, 14, 30];

export default function ChallengesScreen() {
  const { habits, challenges } = useHabitsStore();
  const c = useTheme();

  const [pickerHabitId, setPickerHabitId] = useState<string | null>(null);
  const [pickerDays, setPickerDays] = useState<number>(3);
  const [customDays, setCustomDays] = useState('');

  useEffect(() => {
    loadHabits();
  }, []);

  useEffect(() => {
    refreshChallengeStatuses();
  }, [challenges.length, habits]);

  const active = useMemo(() => challenges.filter((x) => x.status === 'active'), [challenges]);
  const completed = useMemo(
    () => challenges.filter((x) => x.status === 'completed'),
    [challenges],
  );
  const failed = useMemo(() => challenges.filter((x) => x.status === 'failed'), [challenges]);

  const effectiveDays = customDays ? Math.max(1, Math.min(365, Number(customDays) || 0)) : pickerDays;

  const onStart = () => {
    if (!pickerHabitId || effectiveDays < 1) return;
    startChallenge(pickerHabitId, effectiveDays);
    setPickerHabitId(null);
    setCustomDays('');
    celebrate({ kind: 'tick', emoji: '🎯', message: 'Challenge started' });
  };

  const onClaim = (ch: Challenge) => {
    const habit = habits.find((h) => h.id === ch.habitId);
    claimChallenge(ch.id);
    celebrate({
      kind: 'big',
      emoji: '🏆',
      message: `${ch.days}-day ${habit?.name ?? 'challenge'} crushed!`,
    });
  };

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <ThemedText type="title">Challenges</ThemedText>
            <ThemedText style={{ color: c.subtle }}>
              Commit to a streak. Earn the reward.
            </ThemedText>
          </View>

          {active.length > 0 ? (
            <View style={styles.section}>
              <ThemedText type="defaultSemiBold">Active</ThemedText>
              {active.map((ch) => (
                <ChallengeCard
                  key={ch.id}
                  challenge={ch}
                  habits={habits}
                  c={c}
                  onAbandon={() => abandonChallenge(ch.id)}
                />
              ))}
            </View>
          ) : null}

          {completed.filter((x) => !x.claimedAt).length > 0 ? (
            <View style={styles.section}>
              <ThemedText type="defaultSemiBold">Reward waiting</ThemedText>
              {completed
                .filter((x) => !x.claimedAt)
                .map((ch) => {
                  const habit = habits.find((h) => h.id === ch.habitId);
                  return (
                    <View
                      key={ch.id}
                      style={[styles.rewardCard, { borderColor: c.tint, backgroundColor: c.tint + '14' }]}>
                      <ThemedText style={styles.rewardEmoji}>🏆</ThemedText>
                      <ThemedText type="defaultSemiBold" style={styles.center}>
                        You crushed {ch.days} days of {habit?.name ?? 'your habit'}
                      </ThemedText>
                      <Pressable
                        onPress={() => onClaim(ch)}
                        style={[styles.claimBtn, { backgroundColor: c.tint }]}>
                        <ThemedText style={[styles.claimText, { color: c.onTint }]}>
                          Claim reward 🎉
                        </ThemedText>
                      </Pressable>
                    </View>
                  );
                })}
            </View>
          ) : null}

          <View
            style={[
              styles.section,
              styles.startCard,
              { borderColor: c.border, backgroundColor: c.card },
            ]}>
            <ThemedText type="defaultSemiBold">Start a new challenge</ThemedText>
            {habits.length === 0 ? (
              <ThemedText style={{ color: c.subtle }}>
                Add a habit first, then come back here.
              </ThemedText>
            ) : (
              <>
                <ThemedText style={[styles.label, { color: c.subtle }]}>Pick a habit</ThemedText>
                <View style={styles.habitPicker}>
                  {habits.map((h) => {
                    const sel = pickerHabitId === h.id;
                    return (
                      <Pressable
                        key={h.id}
                        onPress={() => setPickerHabitId(h.id)}
                        style={[
                          styles.habitChip,
                          { borderColor: c.border },
                          sel && { borderColor: c.tint, backgroundColor: c.tint + '1f' },
                        ]}>
                        <ThemedText style={styles.chipEmoji}>{h.emoji}</ThemedText>
                        <ThemedText
                          style={[
                            styles.chipLabel,
                            { color: sel ? c.tint : c.text },
                            sel && { fontWeight: '700' },
                          ]}
                          numberOfLines={1}>
                          {h.name}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>

                <ThemedText style={[styles.label, { color: c.subtle }]}>Duration</ThemedText>
                <View style={styles.daysRow}>
                  {PRESET_DAYS.map((d) => {
                    const sel = !customDays && pickerDays === d;
                    return (
                      <Pressable
                        key={d}
                        onPress={() => {
                          setPickerDays(d);
                          setCustomDays('');
                        }}
                        style={[
                          styles.dayChip,
                          { borderColor: c.border },
                          sel && { borderColor: c.tint, backgroundColor: c.tint + '1f' },
                        ]}>
                        <ThemedText
                          style={[
                            styles.chipLabel,
                            { color: sel ? c.tint : c.text },
                            sel && { fontWeight: '700' },
                          ]}>
                          {d}d
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.customRow}>
                  <ThemedText style={[styles.label, { color: c.subtle }]}>Or custom</ThemedText>
                  <TextInput
                    value={customDays}
                    onChangeText={setCustomDays}
                    placeholder="days"
                    placeholderTextColor={c.subtle}
                    keyboardType="number-pad"
                    style={[
                      styles.customInput,
                      {
                        borderColor: customDays ? c.tint : c.border,
                        color: c.text,
                      },
                    ]}
                  />
                </View>

                <Pressable
                  onPress={onStart}
                  disabled={!pickerHabitId}
                  style={[
                    styles.startBtn,
                    { backgroundColor: c.tint, opacity: pickerHabitId ? 1 : 0.4 },
                  ]}>
                  <ThemedText style={[styles.startText, { color: c.onTint }]}>
                    Start {effectiveDays}-day challenge 🚀
                  </ThemedText>
                </Pressable>
              </>
            )}
          </View>

          {completed.filter((x) => x.claimedAt).length > 0 || failed.length > 0 ? (
            <View style={styles.section}>
              <ThemedText type="defaultSemiBold">History</ThemedText>
              {[...completed.filter((x) => x.claimedAt), ...failed].map((ch) => {
                const habit = habits.find((h) => h.id === ch.habitId);
                const isWin = ch.status === 'completed';
                return (
                  <View
                    key={ch.id}
                    style={[styles.historyRow, { borderColor: c.border, backgroundColor: c.card }]}>
                    <ThemedText style={styles.historyIcon}>{isWin ? '🏆' : '💤'}</ThemedText>
                    <View style={styles.flex}>
                      <ThemedText type="defaultSemiBold" numberOfLines={1}>
                        {habit?.name ?? 'Habit'} · {ch.days} days
                      </ThemedText>
                      <ThemedText style={[styles.cardHint, { color: c.subtle }]} numberOfLines={1}>
                        Started {ch.startDate} · {isWin ? 'Completed' : 'Missed'}
                      </ThemedText>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function ChallengeCard({
  challenge,
  habits,
  c,
  onAbandon,
}: {
  challenge: Challenge;
  habits: ReturnType<typeof useHabitsStore>['habits'];
  c: ReturnType<typeof useTheme>;
  onAbandon: () => void;
}) {
  const habit = habits.find((h) => h.id === challenge.habitId);
  const { days, doneCount, total } = challengeProgress(challenge);
  const pct = doneCount / total;
  return (
    <View style={[styles.activeCard, { borderColor: c.border, backgroundColor: c.card }]}>
      <View style={styles.activeHeader}>
        <ThemedText style={styles.emoji}>{habit?.emoji ?? '🎯'}</ThemedText>
        <View style={styles.flex}>
          <ThemedText type="defaultSemiBold" numberOfLines={1}>
            {habit?.name ?? 'Habit'}
          </ThemedText>
          <ThemedText style={[styles.cardHint, { color: c.subtle }]}>
            {doneCount} of {total} days
          </ThemedText>
        </View>
        <Pressable onPress={onAbandon} hitSlop={10}>
          <ThemedText style={[styles.abandon, { color: c.subtle }]}>Abandon</ThemedText>
        </Pressable>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: c.muted }]}>
        <View style={[styles.progressFill, { backgroundColor: c.tint, width: `${pct * 100}%` }]} />
      </View>
      <View style={styles.daysGrid}>
        {days.map((d, i) => (
          <View
            key={d.key}
            style={[
              styles.dayPip,
              {
                borderColor: d.done ? c.tint : c.border,
                backgroundColor: d.done ? c.tint : 'transparent',
              },
            ]}>
            <ThemedText style={[styles.dayPipText, { color: d.done ? c.onTint : c.subtle }]}>
              {i + 1}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  header: { paddingHorizontal: 4, paddingTop: 4, gap: 4 },
  section: { gap: 10 },
  startCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  label: { fontSize: 12, marginTop: 4 },
  habitPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  habitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: '100%',
  },
  chipEmoji: { fontSize: 16 },
  chipLabel: { fontSize: 14 },
  daysRow: { flexDirection: 'row', gap: 8 },
  dayChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  customInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  startBtn: {
    marginTop: 6,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: { fontWeight: '700', fontSize: 16 },
  activeCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  activeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { fontSize: 22 },
  abandon: { fontSize: 13, textDecorationLine: 'underline' },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dayPip: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPipText: { fontSize: 13, fontWeight: '700' },
  rewardCard: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  rewardEmoji: { fontSize: 40 },
  claimBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimText: { fontWeight: '700', fontSize: 15 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  historyIcon: { fontSize: 22 },
  cardHint: { fontSize: 12 },
});
