import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useGameStore } from '../store/useGameStore';
import { theme } from './theme';

type Editing = { mode: 'add' } | { mode: 'edit'; id: string; title: string } | null;

export function QuickActions() {
  const quickActions = useGameStore((s) => s.quickActions);
  const tapQuickAction = useGameStore((s) => s.tapQuickAction);
  const addQuickAction = useGameStore((s) => s.addQuickAction);
  const renameQuickAction = useGameStore((s) => s.renameQuickAction);
  const deleteQuickAction = useGameStore((s) => s.deleteQuickAction);
  const [editing, setEditing] = useState<Editing>(null);
  const [text, setText] = useState('');

  const open = (e: Editing) => {
    setText(e && e.mode === 'edit' ? e.title : '');
    setEditing(e);
  };
  const save = () => {
    if (!editing) return;
    const ok =
      editing.mode === 'add'
        ? addQuickAction(text) !== null
        : (renameQuickAction(editing.id, text), text.trim().length > 0);
    if (ok) setEditing(null);
  };

  return (
    <View>
      <Text style={styles.heading}>Quick actions</Text>
      <View style={styles.grid}>
        {quickActions.map((q) => (
          <Pressable
            key={q.id}
            testID={`quick-${q.id}`}
            style={styles.tile}
            onPress={() => tapQuickAction(q.id)}
            onLongPress={() => open({ mode: 'edit', id: q.id, title: q.title })}
          >
            <Text style={styles.tileTitle}>{q.title}</Text>
            <Text style={styles.tileSub}>{`${q.count} so far`}</Text>
          </Pressable>
        ))}
        <Pressable style={[styles.tile, styles.addTile]} onPress={() => open({ mode: 'add' })}>
          <Text style={styles.addText}>Add action</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>Tap to earn a coin. Hold a button to rename or delete it.</Text>

      <Modal transparent animationType="fade" visible={editing !== null} onRequestClose={() => setEditing(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{editing?.mode === 'edit' ? 'Edit action' : 'New action'}</Text>
            <TextInput
              testID="action-input"
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Action name"
              placeholderTextColor={theme.textMuted}
              autoFocus
            />
            <View style={styles.sheetRow}>
              {editing?.mode === 'edit' ? (
                <Pressable
                  testID="action-delete"
                  onPress={() => {
                    deleteQuickAction(editing.id);
                    setEditing(null);
                  }}
                >
                  <Text style={styles.delete}>Delete</Text>
                </Pressable>
              ) : (
                <View />
              )}
              <View style={styles.sheetRow}>
                <Pressable onPress={() => setEditing(null)}>
                  <Text style={styles.cancel}>Cancel</Text>
                </Pressable>
                <Pressable testID="action-save" onPress={save} style={styles.save}>
                  <Text style={styles.saveText}>Save</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: theme.heading, fontSize: 18, fontWeight: '700', color: theme.text, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: theme.card,
    borderWidth: 1.5,
    borderColor: theme.brass,
    borderRadius: 12,
    padding: 12,
    minHeight: 58,
    justifyContent: 'center',
  },
  tileTitle: { color: theme.text, fontWeight: '700', fontSize: 15 },
  tileSub: { color: theme.textMuted, fontSize: 12, marginTop: 2 },
  addTile: { backgroundColor: 'transparent', borderStyle: 'dashed', alignItems: 'center' },
  addText: { color: theme.wood, fontSize: 14 },
  hint: { color: theme.textMuted, fontSize: 12, marginTop: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(60,36,20,0.5)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: theme.card, borderRadius: 16, padding: 18 },
  sheetTitle: { fontFamily: theme.heading, fontSize: 18, fontWeight: '700', color: theme.text, marginBottom: 10 },
  input: { borderBottomWidth: 1, borderBottomColor: theme.brass, color: theme.text, fontSize: 16, paddingVertical: 6 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  delete: { color: '#a3392b', fontWeight: '700' },
  cancel: { color: theme.textMuted, marginRight: 16 },
  save: { backgroundColor: theme.wood, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 8 },
  saveText: { color: theme.card, fontWeight: '700' },
});
