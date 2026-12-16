import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, RadialGradient } from 'react-native-svg';
import type { CardArtSpec } from '../game/cards';

/** Stable pseudo-random numbers from a string, so each card's stars never move. */
function seeded(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h >>> 0) % 10000) / 10000;
  };
}

function Stars({ id, count, maxY }: { id: string; count: number; maxY: number }) {
  const rand = seeded(id);
  return (
    <G>
      {Array.from({ length: count }, (_, i) => (
        <Circle key={i} cx={rand() * 100} cy={rand() * maxY} r={0.3 + rand() * 0.7} fill="#fff" opacity={0.4 + rand() * 0.6} />
      ))}
    </G>
  );
}

function Scene({ art, id }: { art: CardArtSpec; id: string }) {
  switch (art.scene) {
    case 'desert':
      return (
        <G>
          <Stars id={id} count={10} maxY={25} />
          <Circle cx={72} cy={30} r={13} fill={`url(#glow-${id})`} />
          <Circle cx={72} cy={30} r={8} fill={art.glow} />
          <Path d="M0 50 L12 50 L15 38 L30 38 L33 50 L60 50 L63 42 L74 42 L77 50 L100 50 L100 70 L0 70 Z" fill="#00000055" />
          <Path d="M0 56 Q25 52 50 57 T100 55 L100 70 L0 70 Z" fill="#00000088" />
        </G>
      );
    case 'canyon':
      return (
        <G>
          <Stars id={id} count={8} maxY={20} />
          <Circle cx={50} cy={22} r={10} fill={`url(#glow-${id})`} />
          <Path d="M0 0 L0 70 L30 70 L24 50 L28 35 L18 20 L22 0 Z" fill="#00000066" />
          <Path d="M100 0 L100 70 L70 70 L76 52 L70 38 L80 22 L76 0 Z" fill="#00000066" />
          <Path d="M0 62 Q50 56 100 62 L100 70 L0 70 Z" fill="#00000099" />
        </G>
      );
    case 'space':
      return (
        <G>
          <Stars id={id} count={28} maxY={70} />
          <Circle cx={82} cy={16} r={14} fill={`url(#glow-${id})`} />
          <Circle cx={82} cy={16} r={7} fill={art.glow} opacity={0.85} />
          <Path d="M0 70 Q50 58 100 70 Z" fill="#ffffff11" />
        </G>
      );
    case 'planet':
      return (
        <G>
          <Stars id={id} count={20} maxY={70} />
          <Circle cx={30} cy={52} r={30} fill={`url(#glow-${id})`} />
          <Circle cx={30} cy={52} r={20} fill={art.glow} opacity={0.75} />
          <Ellipse cx={30} cy={52} rx={32} ry={6} stroke={art.glow} strokeWidth={1.5} fill="none" opacity={0.8} />
        </G>
      );
    case 'saloon':
      return (
        <G>
          {Array.from({ length: 8 }, (_, i) => (
            <Rect key={i} x={i * 12.5} y={0} width={12} height={70} fill={i % 2 ? '#00000018' : '#ffffff08'} />
          ))}
          <Circle cx={50} cy={10} r={16} fill={`url(#glow-${id})`} />
          <Path d="M46 0 L46 6 L54 6 L54 0 Z" fill="#00000066" />
          <Rect x={0} y={56} width={100} height={14} fill="#00000077" />
          <Rect x={0} y={54} width={100} height={3} fill="#00000044" />
        </G>
      );
    case 'engine':
      return (
        <G>
          <Circle cx={50} cy={40} r={30} fill={`url(#glow-${id})`} />
          <Rect x={0} y={12} width={100} height={4} fill="#00000066" />
          <Rect x={0} y={20} width={100} height={2} fill="#00000044" />
          <Rect x={8} y={0} width={5} height={70} fill="#00000055" />
          <Rect x={87} y={0} width={5} height={70} fill="#00000055" />
          <Circle cx={14} cy={58} r={9} stroke="#00000077" strokeWidth={3} fill="none" strokeDasharray="3 2" />
          <Circle cx={88} cy={52} r={6} stroke="#00000077" strokeWidth={3} fill="none" strokeDasharray="2 2" />
          <Rect x={0} y={62} width={100} height={8} fill="#00000077" />
        </G>
      );
    case 'nebula':
      return (
        <G>
          <Circle cx={30} cy={30} r={28} fill={art.glow} opacity={0.15} />
          <Circle cx={70} cy={40} r={24} fill="#ff4fa3" opacity={0.12} />
          <Circle cx={55} cy={20} r={18} fill="#4fd1ff" opacity={0.12} />
          <Stars id={id} count={30} maxY={70} />
          <Circle cx={50} cy={35} r={22} fill={`url(#glow-${id})`} />
        </G>
      );
  }
}

interface Props {
  art: CardArtSpec;
  id: string;
  /** Width in px. Height follows a 10:7 aspect ratio. */
  width: number;
}

export const CardArt = memo(function CardArt({ art, id, width }: Props) {
  const height = (width * 7) / 10;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Svg width={width} height={height} viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={art.sky[0]} />
            <Stop offset="1" stopColor={art.sky[1]} />
          </LinearGradient>
          <RadialGradient id={`glow-${id}`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={art.glow} stopOpacity="0.9" />
            <Stop offset="1" stopColor={art.glow} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={70} fill={`url(#sky-${id})`} />
        <Scene art={art} id={id} />
      </Svg>
      {art.sidekick ? (
        <Text style={[styles.emoji, { fontSize: width * 0.16, left: width * 0.08, bottom: height * 0.08 }]}>{art.sidekick}</Text>
      ) : null}
      <Text style={[styles.emoji, styles.hero, { fontSize: width * 0.3, bottom: height * 0.1 }]}>{art.hero}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  emoji: {
    position: 'absolute',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  hero: { left: 0, right: 0, textAlign: 'center' },
});
