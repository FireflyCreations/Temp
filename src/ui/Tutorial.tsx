import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, serif } from './theme';

/** Parts of the combat screen a tutorial step can point at. */
export type CoachTarget = 'intent' | 'player' | 'hand' | 'endTurn' | 'heat' | null;

export interface CombatStep {
  text: string;
  target: CoachTarget;
  /** Where the tip box sits, so it never covers what it points at. */
  pos: 'top' | 'bottom';
  /** The step moves on only when the player does this. Without it, a Next button does. */
  until?: 'attack' | 'skill' | 'endTurn';
}

export const COMBAT_STEPS: CombatStep[] = [
  {
    target: 'intent',
    pos: 'bottom',
    text: 'This is your enemy. The glowing NEXT box shows what it will do on its turn.\n\nRight now it says "{next}". Attack means it will hit you for that much damage.',
  },
  {
    target: 'player',
    pos: 'top',
    text: 'This is you. The red bar is your health. The yellow circle is your energy: you get 3 every turn.',
  },
  {
    target: 'hand',
    pos: 'top',
    until: 'attack',
    text: 'These are your cards. The number in the corner is how much energy a card costs.\n\nTap a red ATTACK card to hit the enemy.',
  },
  {
    target: 'hand',
    pos: 'top',
    until: 'skill',
    text: 'Nice shot! Now tap a green SKILL card, like Take Cover. It gives you Block: a shield that soaks up damage until your next turn.',
  },
  {
    target: 'endTurn',
    pos: 'top',
    until: 'endTurn',
    text: 'Out of energy or out of good cards? Tap END TURN. The enemy then takes its turn, and you get a fresh hand.',
  },
  {
    target: 'heat',
    pos: 'top',
    text: 'This is your Heat bar. Some cards raise it.\n\n4 or more: you are Hot and hit harder.\n7 or more when you end your turn: you Overheat and get hurt. If End Turn shows a red warning, cool off first.',
  },
  {
    target: null,
    pos: 'top',
    text: "That's all you need. Keep playing cards and ending turns until the enemy's health bar is empty. Good luck, Captain!",
  },
];

export const END_TURN_STEP = COMBAT_STEPS.findIndex((s) => s.until === 'endTurn');

/** A pulsing gold outline drawn over whatever the tutorial is pointing at. */
export function Glow({ on, radius = 12 }: { on: boolean; radius?: number }) {
  const pulse = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!on) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, pulse]);
  if (!on) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.glow,
        {
          borderRadius: radius,
          opacity: pulse.interpolate({
            inputRange: [0, 1],
            outputRange: [0.45, 1],
          }),
        },
      ]}
    />
  );
}

/** The tutorial's tip box. Floating over the screen, or inline in a page. */
export function Coach({
  text,
  step,
  total,
  nextLabel,
  onNext,
  onSkip,
  pos,
}: {
  text: string;
  step?: number;
  total?: number;
  /** Omit when the step waits for the player to act. */
  nextLabel?: string;
  onNext?: () => void;
  onSkip: () => void;
  pos?: 'top' | 'bottom';
}) {
  return (
    <View style={[styles.box, pos === 'top' && styles.top, pos === 'bottom' && styles.bottom]} accessibilityLiveRegion="polite">
      <View style={styles.head}>
        <Text style={styles.kicker}>TUTORIAL{step != null && total ? `  ·  ${step + 1} of ${total}` : ''}</Text>
        <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.skip}>Skip tutorial</Text>
        </Pressable>
      </View>
      <Text style={styles.text}>{text}</Text>
      {nextLabel && onNext ? (
        <Pressable onPress={onNext} accessibilityRole="button" style={({ pressed }) => [styles.next, pressed && { opacity: 0.8 }]}>
          <Text style={styles.nextText}>{nextLabel}</Text>
        </Pressable>
      ) : (
        <Text style={styles.waiting}>Go ahead, try it.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  glow: {
    borderWidth: 3,
    borderColor: colors.brass,
    backgroundColor: '#e0a94322',
  },
  box: {
    backgroundColor: '#1d1526f2',
    borderColor: colors.brass,
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 12,
  },
  top: { position: 'absolute', top: 34, left: 10, right: 10, zIndex: 50 },
  bottom: { position: 'absolute', bottom: 10, left: 10, right: 10, zIndex: 50 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    color: colors.brass,
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  skip: {
    color: colors.textDim,
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  text: { color: colors.text, fontSize: 16, lineHeight: 23, fontFamily: serif },
  next: {
    alignSelf: 'flex-end',
    backgroundColor: colors.brass,
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  nextText: {
    color: colors.ink,
    fontWeight: '900',
    fontSize: 15,
    fontFamily: serif,
  },
  waiting: {
    color: colors.brass,
    fontStyle: 'italic',
    fontSize: 13,
    alignSelf: 'flex-end',
  },
});
