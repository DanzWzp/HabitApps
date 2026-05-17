import { router } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HabitRow } from '@/components/habit-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import {
  isDoneToday,
  loadHabits,
  refreshChallengeStatuses,
  useHabitsStore,
} from '@/lib/habits-store';

export default function TodayScreen() {
  const { habits, loaded, onboarded, challenges } = useHabitsStore();
  const c = useTheme();

  useEffect(() => {
    loadHabits();
  }, []);

  useEffect(() => {
    if (loaded) refreshChallengeStatuses();
  }, [loaded]);

  useEffect(() => {
    if (loaded && !onboarded) {
      router.replace('/onboarding');
    }
  }, [loaded, onboarded]);

  const doneCount = habits.filter((h) => isDoneToday(h.id)).length;
  const total = habits.length;
  const pct = total > 0 ? doneCount / total : 0;
  const allDone = total > 0 && doneCount === total;

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const activeChallenge = challenges.find((c) => c.status === 'active');

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <View style={styles.header}>
          <ThemedText type="title">Today</ThemedText>
          <ThemedText style={{ color: c.subtle }}>{today}</ThemedText>
          {loaded && total > 0 ? (
            <View style={styles.progressWrap}>
              <View style={[styles.progressTrack, { backgroundColor: c.muted }]}>
                <View
                  style={[styles.progressFill, { backgroundColor: c.tint, width: `${pct * 100}%` }]}
                />
              </View>
              <ThemedText style={[styles.progressLabel, { color: c.tint }]}>
                {doneCount} / {total} {allDone ? '— nailed it 🎯' : 'done'}
              </ThemedText>
            </View>
          ) : null}
          {activeChallenge ? (
            <Pressable
              onPress={() => router.push('/(tabs)/challenges')}
              style={[styles.challengeBanner, { borderColor: c.tint, backgroundColor: c.tint + '14' }]}>
              <ThemedText style={[styles.challengeLabel, { color: c.tint }]}>
                🎯 Challenge in progress — tap to view
              </ThemedText>
            </Pressable>
          ) : null}
        </View>

        {loaded && total === 0 ? (
          <View style={styles.empty}>
            <ThemedText style={{ color: c.subtle }}>
              No habits yet. Add some on the Habits tab.
            </ThemedText>
          </View>
        ) : (
          <FlatList
            data={habits}
            keyExtractor={(h) => h.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => <HabitRow habit={item} />}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 6 },
  progressWrap: { marginTop: 10, gap: 6 },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  progressLabel: { fontSize: 14, fontWeight: '700' },
  challengeBanner: { marginTop: 10, padding: 10, borderRadius: 10, borderWidth: 1 },
  challengeLabel: { fontSize: 14, fontWeight: '600' },
  list: { padding: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
});
