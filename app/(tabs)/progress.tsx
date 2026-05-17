import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import {
  completionsForRange,
  habitStats,
  loadHabits,
  totalCompletionsForRange,
  useHabitsStore,
  weeklySummary,
} from '@/lib/habits-store';

const GRID_DAYS = 30;

export default function ProgressScreen() {
  const { habits, loaded } = useHabitsStore();
  const c = useTheme();

  useEffect(() => {
    loadHabits();
  }, []);

  const weeks = useMemo(() => weeklySummary(6), [habits, loaded]);
  const total30 = useMemo(() => totalCompletionsForRange(30), [habits, loaded]);
  const total7 = useMemo(() => totalCompletionsForRange(7), [habits, loaded]);
  const maxWeek = Math.max(1, ...weeks.map((w) => w.possible));
  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, habitStats(h.id).bestStreak), 0),
    [habits, loaded],
  );

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <ThemedText type="title">Progress</ThemedText>
            <ThemedText style={{ color: c.subtle }}>How consistent you&apos;ve been</ThemedText>
          </View>

          <View style={styles.statsRow}>
            <StatCard label="Last 7 days" value={`${total7}`} c={c} />
            <StatCard label="Last 30 days" value={`${total30}`} c={c} />
            <StatCard label="Best streak" value={`${bestStreak}d`} c={c} />
          </View>

          <View style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
            <ThemedText type="defaultSemiBold">Last 6 weeks</ThemedText>
            <ThemedText style={[styles.cardHint, { color: c.subtle }]}>
              Completions per week
            </ThemedText>
            <View style={styles.barRow}>
              {weeks.map((w, i) => {
                const h = Math.max(4, (w.done / maxWeek) * 110);
                const rate = w.possible ? Math.round((w.done / w.possible) * 100) : 0;
                return (
                  <View key={i} style={styles.barItem}>
                    <ThemedText style={[styles.barCount, { color: c.subtle }]}>{w.done}</ThemedText>
                    <View style={[styles.barTrack, { backgroundColor: c.muted }]}>
                      <View style={[styles.barFill, { backgroundColor: c.tint, height: h }]} />
                    </View>
                    <ThemedText style={[styles.barLabel, { color: c.subtle }]} numberOfLines={1}>
                      {w.label}
                    </ThemedText>
                    <ThemedText style={[styles.barRate, { color: c.tint }]}>{rate}%</ThemedText>
                  </View>
                );
              })}
            </View>
          </View>

          {habits.length === 0 ? (
            <View style={styles.empty}>
              <ThemedText style={{ color: c.subtle }}>
                No habits yet — add some to start tracking progress.
              </ThemedText>
            </View>
          ) : (
            habits.map((h) => {
              const days = completionsForRange(h.id, GRID_DAYS);
              const stats = habitStats(h.id, GRID_DAYS);
              return (
                <View
                  key={h.id}
                  style={[styles.card, { borderColor: c.border, backgroundColor: c.card }]}>
                  <View style={styles.habitHeader}>
                    <ThemedText style={styles.emoji}>{h.emoji}</ThemedText>
                    <View style={styles.flex}>
                      <ThemedText type="defaultSemiBold" numberOfLines={1}>
                        {h.name}
                      </ThemedText>
                      <ThemedText style={[styles.cardHint, { color: c.subtle }]} numberOfLines={1}>
                        {stats.completed}/{stats.activeDays} days · {stats.rate}%
                      </ThemedText>
                    </View>
                  </View>
                  <View style={styles.miniRow}>
                    <MiniStat label="Current" value={`${stats.currentStreak}d`} c={c} />
                    <MiniStat label="Best" value={`${stats.bestStreak}d`} c={c} />
                    <MiniStat label="Rate" value={`${stats.rate}%`} c={c} />
                  </View>
                  <View style={styles.grid}>
                    {days.map((d) => {
                      const intensity =
                        h.type === 'volume' && h.target
                          ? Math.min(1, d.count / h.target)
                          : d.done
                            ? 1
                            : 0;
                      const bg =
                        intensity === 0
                          ? c.muted
                          : c.tint +
                            Math.round(60 + intensity * 195)
                              .toString(16)
                              .padStart(2, '0');
                      return <View key={d.key} style={[styles.cell, { backgroundColor: bg }]} />;
                    })}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function StatCard({
  label,
  value,
  c,
}: {
  label: string;
  value: string;
  c: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={[styles.statCard, { borderColor: c.border, backgroundColor: c.card }]}>
      <ThemedText
        style={[styles.statValue, { color: c.tint }]}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {value}
      </ThemedText>
      <ThemedText style={[styles.statLabel, { color: c.subtle }]} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

function MiniStat({
  label,
  value,
  c,
}: {
  label: string;
  value: string;
  c: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={[styles.miniStat, { backgroundColor: c.muted }]}>
      <ThemedText style={styles.miniValue} numberOfLines={1}>
        {value}
      </ThemedText>
      <ThemedText style={[styles.miniLabel, { color: c.subtle }]} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  header: { paddingHorizontal: 4, paddingTop: 4, gap: 4 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 78,
  },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  cardHint: { fontSize: 12 },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 6,
  },
  barItem: { flex: 1, alignItems: 'center', gap: 4 },
  barCount: { fontSize: 11, fontWeight: '600' },
  barTrack: {
    width: '100%',
    height: 110,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 11 },
  barRate: { fontSize: 11, fontWeight: '700' },
  habitHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { fontSize: 22 },
  miniRow: { flexDirection: 'row', gap: 8 },
  miniStat: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', gap: 2 },
  miniValue: { fontSize: 16, fontWeight: '800' },
  miniLabel: { fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: 18, height: 18, borderRadius: 4 },
  empty: { padding: 32, alignItems: 'center' },
});
