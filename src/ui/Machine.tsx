import { Canvas, Circle, Path } from '@shopify/react-native-skia';
import React, { MutableRefObject, useRef } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { Chamber } from '../physics/chamber';
import { useAppStore } from '../state/useAppStore';
import { buildCapsulePaths } from './capsulePaint';
import { TINTS } from './capsules';
import { machineGeometry } from './geometry';
import { MachineBack, MachineFront } from './MachineArt';
import { theme } from './theme';
import { HANDLE_MS, useMachine } from './useMachine';

type Props = {
  /** Run the frame loop. Tests that don't need movement can pass false. */
  animate?: boolean;
  /** Test hook: receives the live physics chamber. */
  chamberRef?: MutableRefObject<Chamber | null>;
};

export function Machine({ animate = true, chamberRef }: Props) {
  const { width } = useWindowDimensions();
  const g = machineGeometry(Math.min(width, 460) - 32);

  const active = useAppStore((s) => s.collection.activeCapsules);
  const capacity = useAppStore((s) => s.collection.containerCapacity);
  const startNewCollection = useAppStore((s) => s.startNewCollection);
  const full = active >= capacity;

  const { snapshot, startShake, stopShake, dispense } = useMachine(animate, chamberRef);
  const snap = snapshot();

  const spin = useRef(new Animated.Value(0)).current;
  const nudge = useRef(new Animated.Value(0)).current;

  const onHandle = () => {
    if (dispense()) {
      spin.setValue(0);
      Animated.timing(spin, {
        toValue: 1,
        duration: HANDLE_MS,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (!snap.drop) {
      // no coin, or the chamber is full: a small "it won't turn" wiggle
      Animated.sequence([
        Animated.timing(nudge, { toValue: 1, duration: 70, useNativeDriver: true }),
        Animated.timing(nudge, { toValue: -1, duration: 110, useNativeDriver: true }),
        Animated.timing(nudge, { toValue: 0, duration: 70, useNativeDriver: true }),
      ]).start();
    }
  };

  const confirmNewCollection = () =>
    Alert.alert(
      'Start a new collection?',
      'Your capsules are added to your lifetime total and the chamber is emptied. Your coins are kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start new collection', onPress: () => startNewCollection() },
      ],
    );

  // capsules: shared paths, not a component per capsule
  const paths = buildCapsulePaths(snap.capsules, g.cx, g.globeCy, g.k, snap.clearScale);
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const wiggle = nudge.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] });

  const wobbleStyle = {
    transform: [
      { translateX: Math.sin(snap.clock * 52) * snap.wobble * 2.4 },
      { rotate: `${Math.sin(snap.clock * 37) * snap.wobble * 0.012}rad` },
    ],
  };

  // the capsule travelling down the chute
  const dropY = snap.drop ? g.portY + (g.landY - g.portY) * snap.drop.t * snap.drop.t : 0;

  return (
    <View style={styles.wrap}>
      <View style={[{ width: g.W, height: g.H }, wobbleStyle]}>
        <Canvas style={{ width: g.W, height: g.H }}>
          <MachineBack g={g} />
          {TINTS.map((t, i) => (
            <Path key={`b${i}`} path={paths.bottoms[i]} color={t.bottom} />
          ))}
          {TINTS.map((t, i) => (
            <Path key={`t${i}`} path={paths.tops[i]} color={t.top} />
          ))}
          <Path path={paths.seams} style="stroke" strokeWidth={1} color="rgba(60,40,24,0.28)" />
          <Path path={paths.lights} color="rgba(255,255,255,0.6)" />
          <MachineFront g={g} />
          {snap.drop ? (
            <>
              <Circle cx={g.cx} cy={dropY} r={g.capsulePx} color={TINTS[snap.drop.tint].bottom} />
              <Circle cx={g.cx} cy={dropY - g.capsulePx * 0.35} r={g.capsulePx * 0.72} color={TINTS[snap.drop.tint].top} />
            </>
          ) : null}
        </Canvas>

        <Pressable
          testID="handle"
          accessibilityRole="button"
          accessibilityLabel="Turn the handle"
          accessibilityState={{ disabled: full }}
          onPress={onHandle}
          style={{
            position: 'absolute',
            left: g.handle.cx - g.handle.r * 1.5,
            top: g.handle.cy - g.handle.r * 1.5,
            width: g.handle.r * 3,
            height: g.handle.r * 3,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: full ? 0.55 : 1,
          }}
        >
          <Animated.View
            style={{
              width: g.handle.r * 2.3,
              height: g.handle.r * 0.5,
              borderRadius: g.handle.r * 0.25,
              backgroundColor: theme.brassLight,
              borderWidth: 2,
              borderColor: theme.brassDark,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: rot }, { rotate: wiggle }],
            }}
          >
            <View style={[styles.hub, { width: g.handle.r * 0.7, height: g.handle.r * 0.7 }]} />
          </Animated.View>
        </Pressable>
      </View>

      <Text style={styles.caption}>{`${active} of ${capacity} capsules`}</Text>

      {full ? (
        <View style={styles.fullBox}>
          <Text style={styles.fullText}>Your collection is full!</Text>
          <Pressable onPress={confirmNewCollection} style={styles.newButton} accessibilityRole="button">
            <Text style={styles.newButtonText}>Start a new collection</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPressIn={startShake}
        onPressOut={stopShake}
        style={({ pressed }) => [styles.shake, pressed && styles.shakePressed]}
      >
        <Text style={styles.shakeText}>Hold to shake</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  hub: { borderRadius: 99, backgroundColor: theme.brass, borderWidth: 2, borderColor: theme.brassDark },
  caption: { color: theme.inkMuted, marginTop: 10, fontSize: 14 },
  fullBox: { alignItems: 'center', marginTop: 10 },
  fullText: { color: theme.ink, fontFamily: theme.heading, fontSize: 17, fontWeight: '700' },
  newButton: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: theme.brass,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  newButtonText: { color: theme.wood, fontWeight: '700' },
  shake: {
    marginTop: 12,
    backgroundColor: theme.wood,
    borderBottomWidth: 4,
    borderBottomColor: theme.woodDark,
    borderRadius: 12,
    paddingHorizontal: 40,
    paddingVertical: 13,
  },
  shakePressed: { transform: [{ translateY: 2 }], borderBottomWidth: 2 },
  shakeText: { color: theme.cream, fontWeight: '700', fontSize: 16 },
});
