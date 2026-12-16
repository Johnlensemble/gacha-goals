import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { goalProgress } from '../store/selectors';
import type { Goal } from '../store/types';
import { useGameStore } from '../store/useGameStore';
import { AddRow } from './AddRow';
import { TaskRow } from './TaskRow';
import { theme } from './theme';

function GoalCard({ goal }: { goal: Goal }) {
  const tasks = useGameStore((s) => s.tasks);
  const addTask = useGameStore((s) => s.addTask);
  const applyBreakdown = useGameStore((s) => s.applyBreakdown);
  const deleteGoal = useGameStore((s) => s.deleteGoal);
  const { done, total } = goalProgress({ tasks }, goal.id);
  const mine = tasks.filter((t) => t.goalId === goal.id);

  return (
    <View style={styles.card}>
      <Pressable
        onLongPress={() =>
          Alert.alert('Delete goal?', `"${goal.title}" and its tasks will be removed. Coins you earned stay.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteGoal(goal.id) },
          ])
        }
      >
        <View style={styles.cardHead}>
          <Text style={styles.goalTitle}>{goal.title}</Text>
          <Text style={styles.progressText}>{`${done}/${total}`}</Text>
        </View>
      </Pressable>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: total === 0 ? '0%' : `${(done / total) * 100}%` }]} />
      </View>
      {mine.map((t) => (
        <TaskRow key={t.id} task={t} />
      ))}
      <AddRow
        placeholder="Add a task"
        inputTestID={`task-input-${goal.id}`}
        addTestID={`task-add-${goal.id}`}
        onAdd={(text) => addTask(goal.id, text) !== null}
      />
      <Pressable testID={`breakdown-${goal.id}`} onPress={() => void applyBreakdown(goal.id)} style={styles.breakdown}>
        <Text style={styles.breakdownText}>Break it down</Text>
      </Pressable>
    </View>
  );
}

export function GoalsSection() {
  const goals = useGameStore((s) => s.goals);
  const addGoal = useGameStore((s) => s.addGoal);
  return (
    <View>
      <Text style={styles.heading}>Goals</Text>
      {goals.map((g) => (
        <GoalCard key={g.id} goal={g} />
      ))}
      <AddRow
        placeholder="Add a goal"
        inputTestID="goal-input"
        addTestID="goal-add"
        onAdd={(text) => addGoal(text) !== null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: theme.heading, fontSize: 18, fontWeight: '700', color: theme.text, marginBottom: 6 },
  card: {
    backgroundColor: theme.card,
    borderWidth: 1.5,
    borderColor: theme.brass,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalTitle: { flex: 1, color: theme.text, fontWeight: '700', fontSize: 16 },
  progressText: { color: theme.textMuted, fontSize: 13 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#e3d2b4', marginVertical: 8, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: theme.brass },
  breakdown: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: theme.brass,
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  breakdownText: { color: theme.wood, fontSize: 13, fontWeight: '700' },
});
