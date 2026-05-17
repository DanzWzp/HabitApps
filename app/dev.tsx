import { router, Stack } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { celebrate } from '@/lib/celebration';
import {
  challengeProgress,
  devCompleteAllToday,
  devCompleteChallenge,
  devResetAll,
  devShiftChallengeStart,
  setOnboarded,
  todayKey,
  useHabitsStore,
} from '@/lib/habits-store';

export default function DevScreen() {
  const { habits, challenges } = useHabitsStore();
  const c = useTheme();

  const wipe = () => {
    Alert.alert('Wipe all data', 'Delete every habit, challenge and completion?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Wipe',
        style: 'destructive',
        onPress: async () => {
          await devResetAll();
          router.replace('/onboarding');
        },
      },
    ]);
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: 'Developer tools', headerShown: true }} />
      <SafeAreaView style={styles.flex} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
            <ThemedText type="defaultSemiBold">Environment</ThemedText>
            <ThemedText style={[styles.mono, { color: c.subtle }]}>
              today = {todayKey()}
            </ThemedText>
            <ThemedText style={[styles.mono, { color: c.subtle }]}>
              {habits.length} habits · {challenges.length} challenges
            </ThemedText>
          </View>

          <View style={styles.section}>
            <ThemedText type="defaultSemiBold">Challenges</ThemedText>
            {challenges.length === 0 ? (
              <ThemedText style={{ color: c.subtle }}>
                No challenges. Start one on the Challenges tab.
              </ThemedText>
            ) : (
              challenges.map((ch) => {
                const habit = habits.find((h) => h.id === ch.habitId);
                const { doneCount, total } = challengeProgress(ch);
                return (
                  <View
                    key={ch.id}
                    style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
                    <ThemedText type="defaultSemiBold" numberOfLines={1}>
                      {habit?.emoji ?? '🎯'} {habit?.name ?? 'Habit'} · {ch.days}d
                    </ThemedText>
                    <ThemedText style={[styles.mono, { color: c.subtle }]}>
                      start={ch.startDate} · status={ch.status} · {doneCount}/{total} done
                      {ch.claimedAt ? ' · claimed' : ''}
                    </ThemedText>
                    <View style={styles.btnRow}>
                      <DevBtn
                        label="Start −1d"
                        c={c}
                        onPress={() => devShiftChallengeStart(ch.id, -1)}
                      />
                      <DevBtn
                        label="Start +1d"
                        c={c}
                        onPress={() => devShiftChallengeStart(ch.id, 1)}
                      />
                    </View>
                    <DevBtn
                      label="✅ Complete every day (fires reward)"
                      c={c}
                      primary
                      onPress={() => {
                        devCompleteChallenge(ch.id);
                        celebrate({
                          kind: 'big',
                          emoji: '🏆',
                          message: `${ch.days}-day challenge complete!`,
                        });
                      }}
                    />
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.section}>
            <ThemedText type="defaultSemiBold">Quick actions</ThemedText>
            <DevBtn
              label="🎉 Trigger reward animation"
              c={c}
              onPress={() =>
                celebrate({ kind: 'big', emoji: '🏆', message: 'Test reward!' })
              }
            />
            <DevBtn
              label="✨ Trigger small celebration"
              c={c}
              onPress={() => celebrate({ kind: 'tick', emoji: '✨' })}
            />
            <DevBtn
              label="✔️ Mark all habits done today"
              c={c}
              onPress={devCompleteAllToday}
            />
            <DevBtn
              label="↩️ Replay onboarding"
              c={c}
              onPress={() => {
                setOnboarded(false);
                router.replace('/onboarding');
              }}
            />
            <DevBtn label="🗑️ Wipe all data" c={c} danger onPress={wipe} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function DevBtn({
  label,
  onPress,
  c,
  primary,
  danger,
}: {
  label: string;
  onPress: () => void;
  c: ReturnType<typeof useTheme>;
  primary?: boolean;
  danger?: boolean;
}) {
  const bg = primary ? c.tint : 'transparent';
  const fg = primary ? c.onTint : danger ? '#ef4444' : c.text;
  const border = danger ? '#ef4444' : c.border;
  return (
    <Pressable
      onPress={onPress}
      style={[styles.devBtn, { backgroundColor: bg, borderColor: border }]}>
      <ThemedText style={[styles.devBtnText, { color: fg }]}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  section: { gap: 10 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 },
  mono: { fontSize: 12, fontFamily: 'monospace' },
  btnRow: { flexDirection: 'row', gap: 8 },
  devBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  devBtnText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
