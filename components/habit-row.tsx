import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { celebrate } from '@/lib/celebration';
import {
  Habit,
  decrementToday,
  incrementToday,
  progressToday,
  streakFor,
  toggleToday,
  useHabitsStore,
} from '@/lib/habits-store';

type Props = {
  habit: Habit;
};

export function HabitRow({ habit }: Props) {
  useHabitsStore();
  const c = useTheme();

  const { count, target, done } = progressToday(habit.id);
  const streak = streakFor(habit.id);

  const scale = useRef(new Animated.Value(1)).current;
  const wasDoneRef = useRef(done);

  useEffect(() => {
    if (done && !wasDoneRef.current) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.04, duration: 120, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5 }),
      ]).start();
    }
    wasDoneRef.current = done;
  }, [done, scale]);

  const onCheckPress = () => {
    const result = toggleToday(habit.id);
    if (result.nowDone) celebrate({ kind: 'tick', emoji: habit.emoji });
  };

  const onPlus = () => {
    const result = incrementToday(habit.id);
    celebrate({
      kind: result.nowDone ? 'big' : 'tick',
      emoji: habit.emoji,
      message: result.nowDone ? `${habit.name} done!` : undefined,
    });
  };

  const onMinus = () => decrementToday(habit.id);

  if (habit.type === 'volume') {
    const pct = Math.min(1, count / target);
    return (
      <Animated.View
        style={[
          styles.row,
          { borderColor: c.border, backgroundColor: c.card, transform: [{ scale }] },
          done && { backgroundColor: c.tint + '1f', borderColor: c.tint },
        ]}>
        <View style={styles.headerRow}>
          <ThemedText style={styles.emoji}>{habit.emoji}</ThemedText>
          <View style={styles.flex}>
            <ThemedText type="defaultSemiBold" numberOfLines={1}>
              {habit.name}
            </ThemedText>
            <ThemedText style={[styles.subtle, { color: c.subtle }]} numberOfLines={1}>
              {count} / {target}
              {habit.unit ? ` ${habit.unit}` : ''}
              {streak > 0 ? `  ·  🔥 ${streak}` : ''}
            </ThemedText>
          </View>
          {done ? <ThemedText style={[styles.doneBadge, { color: c.tint }]}>✓</ThemedText> : null}
        </View>
        <View style={[styles.progressTrack, { backgroundColor: c.muted }]}>
          <View style={[styles.progressFill, { backgroundColor: c.tint, width: `${pct * 100}%` }]} />
        </View>
        <View style={styles.controls}>
          <Pressable
            onPress={onMinus}
            disabled={count <= 0}
            style={[styles.ctrlBtn, { borderColor: c.border, opacity: count <= 0 ? 0.4 : 1 }]}>
            <ThemedText style={styles.ctrlText}>−</ThemedText>
          </Pressable>
          <Pressable
            onPress={onPlus}
            disabled={count >= target}
            style={[
              styles.ctrlBtn,
              styles.ctrlPrimary,
              { backgroundColor: count >= target ? c.subtle : c.tint, borderColor: c.tint },
            ]}>
            <ThemedText style={[styles.ctrlText, { color: c.onTint }]}>＋ Log</ThemedText>
          </Pressable>
        </View>
      </Animated.View>
    );
  }

  return (
    <Pressable onPress={onCheckPress}>
      <Animated.View
        style={[
          styles.row,
          { borderColor: c.border, backgroundColor: c.card, transform: [{ scale }] },
          done && { backgroundColor: c.tint + '1f', borderColor: c.tint },
        ]}>
        <View style={styles.headerRow}>
          <View
            style={[
              styles.check,
              { borderColor: done ? c.tint : c.border },
              done && { backgroundColor: c.tint },
            ]}>
            {done ? <ThemedText style={[styles.checkMark, { color: c.onTint }]}>✓</ThemedText> : null}
          </View>
          <ThemedText style={styles.emoji}>{habit.emoji}</ThemedText>
          <View style={styles.flex}>
            <ThemedText type="defaultSemiBold" numberOfLines={1}>
              {habit.name}
            </ThemedText>
            {streak > 0 ? (
              <ThemedText style={[styles.subtle, { color: c.subtle }]} numberOfLines={1}>
                🔥 {streak} day streak
              </ThemedText>
            ) : null}
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subtle: { fontSize: 13, marginTop: 2 },
  emoji: { fontSize: 22 },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { fontWeight: '700', fontSize: 16, lineHeight: 18 },
  doneBadge: { fontSize: 22, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  controls: { flexDirection: 'row', gap: 10 },
  ctrlBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlPrimary: { flex: 2 },
  ctrlText: { fontSize: 16, fontWeight: '700' },
});
