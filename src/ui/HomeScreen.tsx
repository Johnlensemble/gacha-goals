import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GachaMachine } from './GachaMachine';
import { GoalsSection } from './GoalsSection';
import { OneTimeTasks } from './OneTimeTasks';
import { QuickActions } from './QuickActions';
import { SettingsScreen } from './SettingsScreen';
import { theme } from './theme';

export function HomeScreen({ animate = true }: { animate?: boolean }) {
  const insets = useSafeAreaInsets();
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <GachaMachine animate={animate} />
        <View style={styles.section}>
          <QuickActions />
        </View>
        <View style={styles.section}>
          <GoalsSection />
        </View>
        <View style={styles.section}>
          <OneTimeTasks />
        </View>
      </ScrollView>
      <Pressable
        testID="settings-button"
        accessibilityLabel="Settings"
        onPress={() => setSettingsOpen(true)}
        style={[styles.gear, { top: insets.top + 8 }]}
      >
        <Text style={styles.gearText}>⚙</Text>
      </Pressable>
      <SettingsScreen visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  content: { padding: 16, paddingBottom: 48 },
  section: { marginTop: 24 },
  gear: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.accentBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearText: { color: '#fff', fontSize: 24 },
});
