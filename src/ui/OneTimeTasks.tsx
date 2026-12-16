import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useGameStore } from '../store/useGameStore';
import { AddRow } from './AddRow';
import { TaskRow } from './TaskRow';
import { theme } from './theme';

export function OneTimeTasks() {
  const tasks = useGameStore((s) => s.tasks);
  const addTask = useGameStore((s) => s.addTask);
  const loose = tasks.filter((t) => t.goalId === null);
  return (
    <View>
      <Text style={styles.heading}>One-time tasks</Text>
      <AddRow
        placeholder="Add a task"
        inputTestID="onetime-input"
        addTestID="onetime-add"
        onAdd={(text) => addTask(null, text) !== null}
      />
      {loose.map((t) => (
        <TaskRow key={t.id} task={t} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: theme.heading, fontSize: 18, fontWeight: '700', color: theme.text, marginBottom: 4 },
});
