import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Task } from '../store/types';
import { useGameStore } from '../store/useGameStore';
import { theme } from './theme';

const CUE_MS = 1800;

export function TaskRow({ task }: { task: Task }) {
  const toggleTask = useGameStore((s) => s.toggleTask);
  const [cue, setCue] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onPress = () => {
    const grants = !task.done && !task.rewarded;
    toggleTask(task.id);
    if (grants) {
      setCue(true);
      timer.current = setTimeout(() => setCue(false), CUE_MS);
    }
  };

  return (
    <Pressable testID={`task-${task.id}`} onPress={onPress} style={styles.row} accessibilityRole="checkbox" accessibilityState={{ checked: task.done }}>
      <View style={[styles.box, task.done && styles.boxDone]}>
        {task.done ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <Text style={[styles.title, task.done && styles.titleDone]}>{task.title}</Text>
      {cue ? <Text style={styles.cue}>+1 coin</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.brass,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  boxDone: { backgroundColor: theme.brass },
  tick: { color: theme.card, fontWeight: '700', fontSize: 13 },
  title: { flex: 1, color: theme.text, fontSize: 15 },
  titleDone: { textDecorationLine: 'line-through', color: theme.textMuted },
  cue: { color: theme.brassDark, fontWeight: '700', fontSize: 12 },
});
