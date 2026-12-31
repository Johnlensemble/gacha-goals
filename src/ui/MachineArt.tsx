import { Circle, RoundedRect } from '@shopify/react-native-skia';
import React from 'react';
import { TINTS } from './capsules';
import type { Geometry } from './geometry';
import { theme } from './theme';

const GLASS = 'rgba(222,234,230,0.55)';
const RECESS = '#3b2a1e';

/** Everything behind the capsules: wooden base and the glass globe. */
export function MachineBack({ g }: { g: Geometry }) {
  const baseY = g.globeCy + g.R * 0.66;
  return (
    <>
      <RoundedRect x={g.W * 0.04} y={baseY} width={g.W * 0.92} height={g.H - baseY} r={26} color={theme.wood} />
      <RoundedRect x={g.W * 0.04} y={baseY} width={g.W * 0.92} height={10} r={5} color={theme.brass} />
      <Circle cx={g.cx} cy={g.globeCy} r={g.R} color={GLASS} />
    </>
  );
}

/** Everything in front of the capsules: glass shine, brass collar, enamel body, slot, window, reservoir. */
export function MachineFront({ g }: { g: Geometry }) {
  const { W } = g;
  return (
    <>
      {/* glass shine and rim */}
      <Circle cx={g.cx} cy={g.globeCy} r={g.R} style="stroke" strokeWidth={4} color="rgba(255,255,255,0.55)" />
      <Circle cx={g.cx - g.R * 0.55} cy={g.globeCy - g.R * 0.45} r={g.R * 0.08} color="rgba(255,255,255,0.5)" />
      <Circle cx={g.cx - g.R * 0.42} cy={g.globeCy - g.R * 0.6} r={g.R * 0.035} color="rgba(255,255,255,0.55)" />

      {/* brass collar under the globe */}
      <RoundedRect x={g.cx - g.R * 0.66} y={g.globeCy + g.R * 0.78} width={g.R * 1.32} height={g.R * 0.22} r={10} color={theme.brass} />
      <RoundedRect x={g.cx - g.R * 0.66} y={g.globeCy + g.R * 0.78} width={g.R * 1.32} height={g.R * 0.22} r={10} style="stroke" strokeWidth={2} color={theme.brassDark} />

      {/* chute */}
      <RoundedRect x={g.chute.x} y={g.bodyBottom - 2} width={g.chute.w} height={g.chute.bottom - g.bodyBottom + 6} r={6} color={theme.brassDark} />
      <RoundedRect x={g.chute.x + 3} y={g.bodyBottom} width={g.chute.w - 6} height={g.chute.bottom - g.bodyBottom + 2} r={4} color="rgba(40,26,16,0.45)" />

      {/* reservoir on top */}
      <RoundedRect x={W * 0.3} y={W * 0.03} width={W * 0.4} height={g.bodyTop - W * 0.03 + 10} r={20} color="rgba(222,234,230,0.75)" />
      <Circle cx={W * 0.4} cy={W * 0.115} r={W * 0.04} color={TINTS[0].top} />
      <Circle cx={W * 0.5} cy={W * 0.1} r={W * 0.04} color={TINTS[1].top} />
      <Circle cx={W * 0.6} cy={W * 0.115} r={W * 0.04} color={TINTS[3].top} />
      <Circle cx={W * 0.45} cy={W * 0.14} r={W * 0.04} color={TINTS[2].top} />
      <Circle cx={W * 0.55} cy={W * 0.14} r={W * 0.04} color={TINTS[4].top} />
      <RoundedRect x={W * 0.3} y={W * 0.03} width={W * 0.4} height={g.bodyTop - W * 0.03 + 10} r={20} style="stroke" strokeWidth={2.5} color={theme.brass} />
      <RoundedRect x={W * 0.27} y={0} width={W * 0.46} height={W * 0.05} r={9} color={theme.brass} />

      {/* cream enamel body */}
      <RoundedRect x={W * 0.1} y={g.bodyTop} width={W * 0.8} height={g.bodyH} r={26} color={theme.cream} />
      <RoundedRect x={W * 0.1} y={g.bodyTop} width={W * 0.8} height={g.bodyH} r={26} style="stroke" strokeWidth={3} color={theme.brass} />
      <RoundedRect x={W * 0.1 + 8} y={g.bodyTop + 8} width={W * 0.8 - 16} height={10} r={5} color="rgba(255,255,255,0.45)" />

      {/* dispensing window */}
      <RoundedRect x={g.window.x} y={g.window.y} width={g.window.w} height={g.window.h} r={18} color={RECESS} />
      <RoundedRect x={g.window.x} y={g.window.y} width={g.window.w} height={g.window.h} r={18} style="stroke" strokeWidth={3} color={theme.brass} />

      {/* coin slot plate */}
      <RoundedRect x={g.slot.x} y={g.slot.y} width={g.slot.w} height={g.slot.h} r={12} color={theme.brass} />
      <RoundedRect x={g.slot.x} y={g.slot.y} width={g.slot.w} height={g.slot.h} r={12} style="stroke" strokeWidth={2} color={theme.brassDark} />
      <RoundedRect x={g.slot.x + g.slot.w * 0.42} y={g.slot.y + g.slot.h * 0.18} width={g.slot.w * 0.16} height={g.slot.h * 0.64} r={4} color={RECESS} />

      {/* handle plate (the turning bar is a native overlay) */}
      <Circle cx={g.handle.cx} cy={g.handle.cy} r={g.handle.r * 1.3} color={theme.brassDark} />
      <Circle cx={g.handle.cx} cy={g.handle.cy} r={g.handle.r * 1.1} color={theme.brass} />
    </>
  );
}
