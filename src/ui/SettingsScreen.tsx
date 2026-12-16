import React from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useGameStore } from '../store/useGameStore';
import { theme } from './theme';

type Props = { visible: boolean; onClose: () => void };

export function SettingsScreen({ visible, onClose }: Props) {
  const resetAll = useGameStore((s) => s.resetAll);
  const confirmReset = () =>
    Alert.alert('Reset all data?', 'Coins, capsules, goals and tasks will be erased.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          resetAll();
          onClose();
        },
      },
    ]);
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Settings</Text>
          <Pressable style={styles.danger} onPress={confirmReset}>
            <Text style={styles.dangerText}>Reset all data</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.close}>
            <Text style={styles.closeText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(60,36,20,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: theme.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36 },
  title: { fontFamily: theme.heading, fontSize: 20, fontWeight: '700', color: theme.text, marginBottom: 16 },
  danger: { borderWidth: 1.5, borderColor: '#a3392b', borderRadius: 10, padding: 12, alignItems: 'center' },
  dangerText: { color: '#a3392b', fontWeight: '700' },
  close: { marginTop: 16, alignItems: 'center', padding: 10 },
  closeText: { color: theme.wood, fontWeight: '700' },
});
