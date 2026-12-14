import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CAPSULE_TOTAL } from '../store/types';
import { capsuleStyle } from './capsules';
import { theme } from './theme';

type Props = { capsuleId: number | null; onClose: () => void };

export function RevealModal({ capsuleId, onClose }: Props) {
  if (capsuleId === null) return null;
  const { color, accent } = capsuleStyle(capsuleId);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} testID="reveal">
          <Text style={styles.title}>You got a capsule!</Text>
          <View style={[styles.capsule, { backgroundColor: color, borderColor: accent }]} />
          <Text style={styles.label}>
            Capsule {capsuleId + 1} of {CAPSULE_TOTAL}
          </Text>
          <Pressable style={styles.button} onPress={onClose} accessibilityRole="button">
            <Text style={styles.buttonText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(60,36,20,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: theme.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    width: 280,
    borderWidth: 2,
    borderColor: theme.brass,
  },
  title: { fontFamily: theme.heading, fontSize: 20, fontWeight: '700', color: theme.text },
  capsule: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, marginVertical: 20 },
  label: { color: theme.textMuted, marginBottom: 16 },
  button: { backgroundColor: theme.wood, borderRadius: 10, paddingHorizontal: 28, paddingVertical: 10 },
  buttonText: { color: theme.card, fontWeight: '700' },
});
