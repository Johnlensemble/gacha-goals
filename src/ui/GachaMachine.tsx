import { Canvas, Circle, Group, Line, RoundedRect, vec } from '@shopify/react-native-skia';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { addBody, createWorld, shake, step, World } from '../physics/world';
import { CAPSULE_TOTAL } from '../store/types';
import { useGameStore } from '../store/useGameStore';
import { capsuleStyle } from './capsules';
import { RevealModal } from './RevealModal';
import { theme } from './theme';

export const ROLL_MS = 700;
const MAX_DRAWN = 12;
const SHAKE_EVERY_MS = 110;

type Props = {
  /** Run the render/physics loop. Tests pass false to avoid timer-driven updates. */
  animate?: boolean;
};

export function GachaMachine({ animate = true }: Props) {
  const { width: screenW } = useWindowDimensions();
  const W = Math.min(screenW, 460) - 32;
  const globeR = W * 0.37;
  const capR = globeR * 0.11;
  const globeCx = W / 2;
  const globeCy = globeR + W * 0.1;
  const baseTop = globeCy + globeR * 0.95;
  const H = baseTop + W * 0.36;

  const coins = useGameStore((s) => s.coins);
  const collection = useGameStore((s) => s.collection);
  const rollCapsule = useGameStore((s) => s.rollCapsule);

  const worldRef = useRef<World>(createWorld(globeR, capR));
  const [, setTick] = useState(0);
  const [revealId, setRevealId] = useState<number | null>(null);
  const rolling = useRef(false);
  const spin = useRef(new Animated.Value(0)).current;
  const shakeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the world in sync with the collection (newest capsules, capped).
  useEffect(() => {
    const world = worldRef.current;
    const wanted = collection.slice(-MAX_DRAWN);
    world.bodies = world.bodies.filter((b) => wanted.includes(b.id));
    for (const id of wanted) {
      if (!world.bodies.some((b) => b.id === id)) addBody(world, id);
    }
  }, [collection]);

  // Frame loop.
  useEffect(() => {
    if (!animate) return;
    let raf = 0;
    let last = Date.now();
    const loop = () => {
      const now = Date.now();
      step(worldRef.current, (now - last) / 1000);
      last = now;
      setTick((t) => (t + 1) % 1_000_000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [animate]);

  useEffect(
    () => () => {
      if (shakeTimer.current) clearInterval(shakeTimer.current);
      if (rollTimer.current) clearTimeout(rollTimer.current);
    },
    [],
  );

  const startShake = useCallback(() => {
    if (shakeTimer.current) return;
    shake(worldRef.current);
    shakeTimer.current = setInterval(() => shake(worldRef.current, 350), SHAKE_EVERY_MS);
  }, []);
  const stopShake = useCallback(() => {
    if (shakeTimer.current) clearInterval(shakeTimer.current);
    shakeTimer.current = null;
  }, []);

  const onHandle = useCallback(() => {
    if (rolling.current) return;
    if (useGameStore.getState().coins < 1) {
      shake(worldRef.current, 250); // gentle "no coin" feedback
      return;
    }
    const id = rollCapsule();
    if (id === null) return;
    rolling.current = true;
    spin.setValue(0);
    Animated.timing(spin, {
      toValue: 1,
      duration: ROLL_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start();
    rollTimer.current = setTimeout(() => setRevealId(id), ROLL_MS);
  }, [rollCapsule, spin]);

  const onCloseReveal = useCallback(() => {
    setRevealId(null);
    rolling.current = false;
  }, []);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const slotR = W * 0.085;
  const slotCy = baseTop + (H - baseTop) * 0.4;

  return (
    <View style={styles.wrap}>
      <View style={{ width: W, height: H }}>
        <Canvas style={{ width: W, height: H }}>
          {/* top cap with three knobs */}
          <RoundedRect x={W * 0.28} y={0} width={W * 0.44} height={globeCy - globeR * 0.6} r={18} color="#f3e6cf" />
          <Circle cx={W * 0.4} cy={W * 0.055} r={W * 0.03} color="#d4849b" />
          <Circle cx={W * 0.5} cy={W * 0.065} r={W * 0.03} color="#7fa6c8" />
          <Circle cx={W * 0.6} cy={W * 0.055} r={W * 0.03} color="#a98bd0" />
          <RoundedRect x={W * 0.36} y={W * 0.1} width={W * 0.28} height={W * 0.07} r={4} color="#e3cfa9" />
          {/* body */}
          <RoundedRect x={W * 0.04} y={baseTop} width={W * 0.92} height={H - baseTop} r={28} color={theme.wood} />
          <RoundedRect x={W * 0.04} y={baseTop - 6} width={W * 0.92} height={12} r={6} color={theme.brass} />
          {/* globe */}
          <Circle cx={globeCx} cy={globeCy} r={globeR} color={theme.glass} />
          <Circle cx={globeCx - globeR * 0.55} cy={globeCy - globeR * 0.5} r={globeR * 0.09} color={theme.glassShine} />
          <Group transform={[{ translateX: globeCx }, { translateY: globeCy }]}>
            {worldRef.current.bodies.map((b) => {
              const st = capsuleStyle(b.id);
              const a = b.id * 0.7;
              return (
                <Group key={b.id}>
                  <Circle cx={b.x} cy={b.y} r={b.r} color={st.color} />
                  <Line
                    p1={vec(b.x - Math.cos(a) * b.r, b.y - Math.sin(a) * b.r)}
                    p2={vec(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r)}
                    color={st.accent}
                    strokeWidth={2}
                  />
                  <Circle cx={b.x + b.r * 0.3} cy={b.y + b.r * 0.35} r={b.r * 0.14} color="#fbf3e2" />
                </Group>
              );
            })}
          </Group>
          <Circle cx={globeCx} cy={globeCy} r={globeR} style="stroke" strokeWidth={6} color={theme.brass} />
          {/* coin slot */}
          <Circle cx={globeCx} cy={slotCy} r={slotR} color={theme.brass} />
          <Circle cx={globeCx} cy={slotCy} r={slotR} style="stroke" strokeWidth={3} color={theme.brassDark} />
        </Canvas>
        <Pressable
          testID="handle"
          accessibilityRole="button"
          accessibilityLabel="Turn the handle"
          onPress={onHandle}
          style={{
            position: 'absolute',
            left: globeCx - slotR - 6,
            top: slotCy - slotR - 6,
            width: (slotR + 6) * 2,
            height: (slotR + 6) * 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Animated.View
            style={{
              width: slotR * 1.2,
              height: slotR * 0.28,
              borderRadius: 6,
              backgroundColor: theme.brassDark,
              transform: [{ rotate: rotate }],
            }}
          />
        </Pressable>
      </View>

      <Text style={styles.caption}>{`Turn the handle. ${collection.length} of ${CAPSULE_TOTAL} capsules.`}</Text>
      <Text style={styles.coins}>{coins === 1 ? '1 coin' : `${coins} coins`}</Text>
      <Pressable
        accessibilityRole="button"
        onPressIn={startShake}
        onPressOut={stopShake}
        style={styles.shakeButton}
      >
        <Text style={styles.shakeText}>Hold to shake</Text>
      </Pressable>

      <RevealModal capsuleId={revealId} onClose={onCloseReveal} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  caption: { color: theme.text, marginTop: 8, fontSize: 14 },
  coins: { color: theme.textMuted, marginTop: 2, fontSize: 12 },
  shakeButton: {
    marginTop: 12,
    backgroundColor: theme.wood,
    borderBottomWidth: 4,
    borderBottomColor: theme.woodDark,
    borderRadius: 10,
    paddingHorizontal: 36,
    paddingVertical: 12,
  },
  shakeText: { color: theme.card, fontWeight: '700', fontSize: 16 },
});
