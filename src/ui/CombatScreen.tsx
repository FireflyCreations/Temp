import React, { useEffect, useState } from 'react';
import { Animated, Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CARDS } from '../game/cards';
import { ELITE_TRAITS, ENEMIES } from '../game/enemies';
import { MAP_ROWS, ROW_NAMES } from '../game/map';
import { canPlay, currentMove, hitDamage, redline } from '../game/engine';
import { GEAR } from '../game/gear';
import type { CardInstance, EnemyMove, GameAction, GameState, Statuses } from '../game/types';
import { ENEMY_ART, GEAR_ART } from './art';
import { CardView } from './CardView';
import { Bar, Button, CardListModal, HeatGauge, StatusChips } from './widgets';
import { colors, serif } from './theme';
import { COMBAT_STEPS, Coach, END_TURN_STEP, Glow } from './Tutorial';

function describeIntent(move: EnemyMove, enemy: Statuses, player: Statuses) {
  return move.actions.map((a) => {
    switch (a.kind) {
      case 'attack': {
        const dmg = hitDamage(a.damage, enemy, player);
        return a.times && a.times > 1 ? `Attack ${dmg}×${a.times}` : `Attack ${dmg}`;
      }
      case 'block':
        return `Block ${a.amount}`;
      case 'strength':
        return `Strength +${a.amount}`;
      case 'debuff':
        return a.status === 'rattled' ? `Rattle ${a.amount}` : `Expose ${a.amount}`;
      case 'heat':
        return `Jam +${a.amount} Heat`;
    }
  });
}

const POWER_NAMES = {
  tunedEngine: 'Tuned Engine',
  ironNerve: 'Iron Nerve',
  scorchedEarth: 'Scorched Earth',
  fireproof: 'Asbestos Duster',
  deadeye: 'Deadeye',
  rhythm: "Gunslinger's Rhythm",
  steadyHands: 'Steady Hands',
  entrench: 'Dig In',
} as const;

/** Tutorial hooks for the first fight: the current step, and how to move on or quit. */
export interface CombatCoach {
  step: number;
  goTo: (step: number) => void;
  skip: () => void;
}

export function CombatScreen({
  state,
  dispatch: rawDispatch,
  coach,
}: {
  state: GameState;
  dispatch: (a: GameAction) => void;
  coach?: CombatCoach;
}) {
  const c = state.combat!;
  const tip = coach ? COMBAT_STEPS[coach.step] : undefined;
  const target = tip?.target ?? null;

  // During the tutorial, watch what the player does so steps can wait for it.
  const dispatch = (a: GameAction) => {
    if (coach && tip?.until) {
      if (a.type === 'END_TURN' && coach.step <= END_TURN_STEP) coach.goTo(END_TURN_STEP + 1);
      if (a.type === 'PLAY_CARD' && canPlay(state, a.uid)) {
        const card = c.hand.find((h) => h.uid === a.uid);
        if (card && CARDS[card.defId].type === tip.until) coach.goTo(coach.step + 1);
      }
    }
    rawDispatch(a);
  };
  const enemyDef = ENEMIES[c.enemy.defId];
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 520);
  const cardW = Math.min(132, (contentW - 24) / 3.4);
  const [pile, setPile] = useState<{ title: string; cards: CardInstance[] } | null>(null);

  // Hit feedback: shake the enemy, flash the screen, float the numbers.
  const shake = useState(() => new Animated.Value(0))[0];
  const flash = useState(() => new Animated.Value(0))[0];
  const [flashColor, setFlashColor] = useState(colors.hp);
  const [popup, setPopup] = useState<{ text: string; key: number; color: string } | null>(null);
  const popAnim = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    const ev = state.events;
    if (!ev.length) return;
    const dealt = ev.filter((e) => e.kind === 'enemyHit').reduce((a, e) => a + e.amount, 0);
    const taken = ev.filter((e) => e.kind === 'playerHit').reduce((a, e) => a + e.amount, 0);
    const overheat = ev.find((e) => e.kind === 'overheat');
    if (ev.some((e) => e.kind === 'enemyHit')) {
      shake.setValue(0);
      Animated.sequence(
        [10, -10, 6, -6, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 45, useNativeDriver: true })),
      ).start();
    }
    if (taken > 0 || overheat) {
      // Animation state is driven by engine events, so it is set from this effect on purpose.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFlashColor(overheat ? colors.heatHot : colors.hp);
      flash.setValue(0.45);
      Animated.timing(flash, { toValue: 0, duration: 450, useNativeDriver: true }).start();
    }
    const text = overheat
      ? `OVERHEAT −${overheat.amount}`
      : dealt > 0
        ? `−${dealt}`
        : taken > 0
          ? `You take ${taken}`
          : null;
    if (text) {
      setPopup({ text, key: Date.now(), color: overheat ? colors.heatHot : dealt > 0 ? '#fff' : colors.hp });
      popAnim.setValue(0);
      Animated.timing(popAnim, { toValue: 1, duration: 900, useNativeDriver: true }).start();
    }
  }, [state.events, shake, flash, popAnim]);

  const intent = describeIntent(currentMove(c.enemy), c.enemy.statuses, c.statuses);
  const line = redline(state);
  const burn = Math.max(0, (state.crew === 'gus' ? Math.floor(c.heat / 2) : c.heat) - c.powers.fireproof);
  const activePowers = (Object.keys(POWER_NAMES) as (keyof typeof POWER_NAMES)[])
    .filter((k) => c.powers[k] > 0)
    .map((k) => `${POWER_NAMES[k]} ${c.powers[k]}`);

  return (
    <View style={styles.root}>
      {/* Route header */}
      <View style={styles.header}>
        <Text style={styles.floor}>
          {ROW_NAMES[state.floor]} · {state.floor + 1}/{MAP_ROWS}
        </Text>
        <Text style={styles.scrip}>{state.scrip} Scrip</Text>
        <View style={styles.gearRow}>
          {state.gear.map((g) => (
            <Image key={g} source={GEAR_ART[g]} style={styles.gearIcon} accessibilityLabel={GEAR[g].name} />
          ))}
        </View>
      </View>

      {/* Enemy */}
      <Animated.View style={[styles.enemyPanel, { transform: [{ translateX: shake }] }]}>
        <Image
          source={ENEMY_ART[c.enemy.defId]}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          resizeMode="cover"
          accessibilityLabel={enemyDef.name}
        />
        <View style={styles.intent}>
          <Text style={styles.intentLabel}>NEXT: {currentMove(c.enemy).name}</Text>
          <Text style={styles.intentText}>{intent.join('  ')}</Text>
          <Glow on={target === 'intent'} radius={10} />
        </View>
        {popup ? (
          <Animated.Text
            key={popup.key}
            style={[
              styles.popup,
              {
                color: popup.color,
                opacity: popAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
                transform: [{ translateY: popAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -40] }) }],
              },
            ]}
          >
            {popup.text}
          </Animated.Text>
        ) : null}
        <View style={styles.enemyInfo}>
          <Text style={styles.enemyName}>
            {enemyDef.name}
            {enemyDef.tier !== 'normal' ? `  ·  ${enemyDef.tier.toUpperCase()}` : ''}
          </Text>
          {c.enemy.trait ? (
            <Text style={styles.trait}>
              {ELITE_TRAITS[c.enemy.trait].name}: {ELITE_TRAITS[c.enemy.trait].text}
            </Text>
          ) : null}
          <Bar value={c.enemy.hp} max={c.enemy.maxHp} color={colors.hp} label={`${c.enemy.hp} / ${c.enemy.maxHp}`} />
          <StatusChips statuses={c.enemy.statuses} block={c.enemy.block} />
        </View>
      </Animated.View>

      {/* Player */}
      <View style={styles.playerPanel}>
        <View style={styles.playerTop}>
          <View style={styles.energy} accessibilityLabel={`${c.energy} energy`}>
            <Text style={styles.energyText}>{c.energy}</Text>
            <Text style={styles.energySub}>ENERGY</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Bar value={state.hp} max={state.maxHp} color={colors.hp} label={`Captain  ${state.hp} / ${state.maxHp}`} />
            <StatusChips statuses={c.statuses} block={c.block} />
          </View>
        </View>
        <View>
          <HeatGauge heat={c.heat} redline={line} hotAt={c.hotAt} burn={burn} />
          <Glow on={target === 'heat'} radius={6} />
        </View>
        {activePowers.length ? <Text style={styles.powers}>{activePowers.join('  ·  ')}</Text> : null}
        <Glow on={target === 'player'} radius={0} />
      </View>

      {/* Hand */}
      <View>
        <ScrollView horizontal style={styles.hand} contentContainerStyle={styles.handContent} showsHorizontalScrollIndicator={false}>
          {c.hand.map((card) => (
            <CardView
              key={card.uid}
              uid={card.uid}
              defId={card.defId}
              width={cardW}
              showQuote
              disabled={!canPlay(state, card.uid)}
              onPress={() => dispatch({ type: 'PLAY_CARD', uid: card.uid })}
            />
          ))}
        </ScrollView>
        <Glow on={target === 'hand'} radius={8} />
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Button kind="secondary" label={`Draw ${c.drawPile.length}`} onPress={() => setPile({ title: 'Draw pile (shuffled)', cards: [...c.drawPile].sort((a, b) => a.defId.localeCompare(b.defId)) })} />
        <Button kind="secondary" label={`Discard ${c.discardPile.length}`} onPress={() => setPile({ title: 'Discard pile', cards: c.discardPile })} />
        <View style={{ flex: 1 }}>
          <Button label={c.heat >= line ? `End Turn (−${burn}!)` : 'End Turn'} onPress={() => dispatch({ type: 'END_TURN' })} />
          <Glow on={target === 'endTurn'} radius={12} />
        </View>
      </View>
      <Text style={styles.log} numberOfLines={1}>
        {state.log[state.log.length - 1]}
      </Text>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: flashColor, opacity: flash }]} />
      {coach && tip ? (
        <Coach
          text={tip.text.replace('{next}', intent.join(', '))}
          step={coach.step}
          total={COMBAT_STEPS.length}
          pos={tip.pos}
          nextLabel={tip.until ? undefined : coach.step === COMBAT_STEPS.length - 1 ? "Let's go" : 'Next'}
          onNext={() => coach.goTo(coach.step + 1)}
          onSkip={coach.skip}
        />
      ) : null}
      <CardListModal title={pile?.title ?? ''} cards={pile?.cards ?? null} onClose={() => setPile(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  floor: { color: colors.brass, fontFamily: serif, fontWeight: '700', fontSize: 13 },
  scrip: { color: colors.scrip, fontWeight: '800', fontSize: 12 },
  trait: { color: colors.heatHot, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  gearRow: { flexDirection: 'row', gap: 4 },
  gearIcon: { width: 26, height: 26, borderRadius: 6, borderWidth: 1, borderColor: colors.brass },
  enemyPanel: { height: 250, overflow: 'hidden', justifyContent: 'flex-end', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.panelEdge },
  intent: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#000000aa',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.rust,
  },
  intentLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  intentText: { color: '#fff', fontSize: 15, fontWeight: '900' },
  popup: { position: 'absolute', top: 90, alignSelf: 'center', fontSize: 28, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 6 },
  enemyInfo: { padding: 10, backgroundColor: '#00000077' },
  enemyName: { color: colors.text, fontFamily: serif, fontWeight: '800', fontSize: 15, marginBottom: 4 },
  playerPanel: { padding: 10, gap: 6, backgroundColor: colors.panel },
  playerTop: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  energy: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.energy,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.ink,
  },
  energyText: { fontSize: 20, fontWeight: '900', color: colors.ink, lineHeight: 22 },
  energySub: { fontSize: 7, lineHeight: 9, fontWeight: '900', color: colors.ink, letterSpacing: 0.5 },
  powers: { color: colors.textDim, fontSize: 11 },
  hand: { flexGrow: 0 },
  handContent: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 8, gap: 8 },
  footer: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, alignItems: 'center' },
  log: { color: colors.textDim, fontSize: 11, textAlign: 'center', padding: 6, fontStyle: 'italic' },
});
