import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { addHabit, HabitType, loadHabits, removeHabit, useHabitsStore } from '@/lib/habits-store';

const EMOJIS = ['✨', '💧', '📖', '🧘', '🏃', '🍎', '😴', '🎯', '✍️', '🎵'];

export default function HabitsScreen() {
  const { habits } = useHabitsStore();
  const c = useTheme();

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('✨');
  const [type, setType] = useState<HabitType>('check');
  const [target, setTarget] = useState('3');
  const [unit, setUnit] = useState('');

  useEffect(() => {
    loadHabits();
  }, []);

  const submit = () => {
    if (!name.trim()) return;
    addHabit({
      name,
      emoji,
      type,
      target: type === 'volume' ? Number(target) || 1 : undefined,
      unit: type === 'volume' ? unit : undefined,
    });
    setName('');
    setEmoji('✨');
    setTarget('3');
    setUnit('');
  };

  const confirmDelete = (id: string, label: string) => {
    Alert.alert('Delete habit', `Remove "${label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeHabit(id) },
    ]);
  };

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <View style={styles.header}>
          <ThemedText type="title">Habits</ThemedText>
          <ThemedText style={{ color: c.subtle }}>Add or remove habits to track</ThemedText>
        </View>

        <View style={[styles.addCard, { borderColor: c.border, backgroundColor: c.card }]}>
          <View style={styles.typeRow}>
            <TypePill
              label="Daily check"
              active={type === 'check'}
              onPress={() => setType('check')}
            />
            <TypePill
              label="Volume target"
              active={type === 'volume'}
              onPress={() => setType('volume')}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              value={emoji}
              onChangeText={setEmoji}
              maxLength={2}
              style={[styles.emojiInput, { borderColor: c.border, color: c.text }]}
            />
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={type === 'volume' ? 'e.g. Drink water' : 'New habit name'}
              placeholderTextColor={c.subtle}
              style={[styles.input, { borderColor: c.border, color: c.text }]}
              returnKeyType={type === 'volume' ? 'next' : 'done'}
              onSubmitEditing={type === 'check' ? submit : undefined}
            />
          </View>

          {type === 'volume' ? (
            <View style={styles.row}>
              <TextInput
                value={target}
                onChangeText={setTarget}
                placeholder="Target"
                placeholderTextColor={c.subtle}
                keyboardType="number-pad"
                style={[styles.input, styles.targetInput, { borderColor: c.border, color: c.text }]}
              />
              <TextInput
                value={unit}
                onChangeText={setUnit}
                placeholder="Unit (e.g. glasses)"
                placeholderTextColor={c.subtle}
                style={[styles.input, { borderColor: c.border, color: c.text }]}
              />
            </View>
          ) : null}

          <View style={styles.emojiPicker}>
            {EMOJIS.map((e) => (
              <Pressable
                key={e}
                onPress={() => setEmoji(e)}
                style={[
                  styles.emojiOption,
                  { borderColor: c.border },
                  emoji === e && { borderColor: c.tint, backgroundColor: c.tint + '1f' },
                ]}>
                <ThemedText style={styles.emojiOptionText}>{e}</ThemedText>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={submit}
            style={[styles.addBtn, { backgroundColor: c.tint, opacity: name.trim() ? 1 : 0.5 }]}
            disabled={!name.trim()}>
            <ThemedText style={[styles.addBtnText, { color: c.onTint }]}>Add habit</ThemedText>
          </Pressable>
        </View>

        <FlatList
          data={habits}
          keyExtractor={(h) => h.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <ThemedText style={{ color: c.subtle }}>No habits yet.</ThemedText>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.habitRow, { borderColor: c.border, backgroundColor: c.card }]}>
              <ThemedText style={styles.emoji}>{item.emoji}</ThemedText>
              <View style={styles.flex}>
                <ThemedText type="defaultSemiBold" numberOfLines={1}>
                  {item.name}
                </ThemedText>
                <ThemedText style={[styles.subtle, { color: c.subtle }]} numberOfLines={1}>
                  {item.type === 'volume'
                    ? `${item.target ?? 1}${item.unit ? ` ${item.unit}` : ''} / day`
                    : 'Daily check'}
                </ThemedText>
              </View>
              <Pressable
                onPress={() => confirmDelete(item.id, item.name)}
                hitSlop={10}
                style={styles.deleteBtn}>
                <ThemedText style={[styles.deleteText, { color: c.subtle }]}>✕</ThemedText>
              </Pressable>
            </View>
          )}
        />
      </SafeAreaView>
    </ThemedView>
  );

  function TypePill({
    label,
    active,
    onPress,
  }: {
    label: string;
    active: boolean;
    onPress: () => void;
  }) {
    return (
      <Pressable
        onPress={onPress}
        style={[
          styles.pill,
          { borderColor: c.border },
          active && { borderColor: c.tint, backgroundColor: c.tint + '1f' },
        ]}>
        <ThemedText
          style={[
            styles.pillText,
            { color: active ? c.tint : c.text },
            active && { fontWeight: '700' },
          ]}>
          {label}
        </ThemedText>
      </Pressable>
    );
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 4 },
  subtle: { fontSize: 13 },
  addCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  pill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
  pillText: { fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emojiInput: {
    width: 48,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 20,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  targetInput: { flex: 0, width: 90, textAlign: 'center' },
  addBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { fontWeight: '700', fontSize: 16 },
  emojiPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  emojiOption: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiOptionText: { fontSize: 18 },
  list: { padding: 16, gap: 10 },
  empty: { padding: 32, alignItems: 'center' },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  emoji: { fontSize: 22 },
  deleteBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  deleteText: { fontSize: 18 },
});
