import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { CardArtSpec } from '../game/cards';
import { ENEMIES, FLOOR_NAMES, RUN_MAP } from '../game/enemies';
import { canPlay, currentMove, hitDamage, redline } from '../game/engine';
import { GEAR } from '../game/gear';
import type { CardInstance, EnemyMove, GameAction, GameState, Statuses } from '../game/types';
import { CardArt } from './CardArt';
import { CardView } from './CardView';
import { Bar, Button, CardListModal, HeatGauge, StatusChips } from './widgets';
import { colors, serif } from './theme';

/** Backdrop for each stop on the route. */
const FLOOR_ART: CardArtSpec[] = [
  { sky: ['#f6a04d', '#5a2238'], scene: 'desert', hero: '', glow: '#ffd36b' },
  { sky: ['#2a1f4a', '#0a0814'], scene: 'space', hero: '', glow: '#9fd1ff' },
  { sky: ['#5c4a3a', '#1a120c'], scene: 'canyon', hero: '', glow: '#ffbf7a' },
  { sky: ['#3a4f6a', '#0f1624'], scene: 'planet', hero: '', glow: '#c7e2ff' },
  { sky: ['#8a5a2e', '#2a160c'], scene: 'saloon', hero: '', glow: '#ffcf7a' },
  { sky: ['#1a2a3a', '#06080f'], scene: 'nebula', hero: '', glow: '#a8f0ff' },
  { sky: ['#4a2a6a', '#0a0612'], scene: 'nebula', hero: '', glow: '#ff7aa8' },
];

function describeIntent(move: EnemyMove, enemy: Statuses, player: Statuses) {
  return move.actions.map((a) => {
    switch (a.kind) {
      case 'attack': {
        const dmg = hitDamage(a.damage, enemy, player);
        return a.times && a.times > 1 ? `⚔️ ${dmg}×${a.times}` : `⚔️ ${dmg}`;
      }
      case 'block':
        return `🛡️ ${a.amount}`;
      case 'strength':
        return `💪 +${a.amount}`;
      case 'debuff':
        return a.status === 'rattled' ? `😰 Rattle ${a.amount}` : `🎯 Expose ${a.amount}`;
    }
  });
}

export function CombatScreen({ state, dispatch }: { state: GameState; dispatch: (a: GameAction) => void }) {
  const c = state.combat!;
  const enemyDef = ENEMIES[c.enemy.defId];
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 520);
  const cardW = Math.min(132, (contentW - 24) / 3.4);
  const [pile, setPile] = useState<{ title: string; cards: CardInstance[] } | null>(null);

  // Hit feedback: shake the enemy, flash the screen, float the numbers.
  const shake = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const [flashColor, setFlashColor] = useState(colors.hp);
  const [popup, setPopup] = useState<{ text: string; key: number; color: string } | null>(null);
  const popAnim = useRef(new Animated.Value(0)).current;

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

  return (
    <View style={styles.root}>
      {/* Route header */}
      <View style={styles.header}>
        <Text style={styles.floor}>
          Stop {state.floor + 1}/{RUN_MAP.length} · {FLOOR_NAMES[state.floor]}
        </Text>
        <View style={styles.gearRow}>
          {state.gear.map((g) => (
            <Text key={g} style={styles.gearIcon} accessibilityLabel={GEAR[g].name}>
              {GEAR[g].icon}
            </Text>
          ))}
        </View>
      </View>

      {/* Enemy */}
      <View style={styles.enemyPanel}>
        <View style={StyleSheet.absoluteFill}>
          <CardArt art={FLOOR_ART[state.floor]} id={`floor${state.floor}`} width={contentW} />
        </View>
        <View style={styles.intent}>
          <Text style={styles.intentLabel}>NEXT: {currentMove(c.enemy).name}</Text>
          <Text style={styles.intentText}>{intent.join('  ')}</Text>
        </View>
        <Animated.Text style={[styles.portrait, { transform: [{ translateX: shake }] }]}>{enemyDef.portrait}</Animated.Text>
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
          <Bar value={c.enemy.hp} max={c.enemy.maxHp} color={colors.hp} label={`${c.enemy.hp} / ${c.enemy.maxHp}`} />
          <StatusChips statuses={c.enemy.statuses} block={c.enemy.block} />
        </View>
      </View>

      {/* Player */}
      <View style={styles.playerPanel}>
        <View style={styles.playerTop}>
          <View style={styles.energy} accessibilityLabel={`${c.energy} energy`}>
            <Text style={styles.energyText}>{c.energy}</Text>
            <Text style={styles.energySub}>⚡</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Bar value={state.hp} max={state.maxHp} color={colors.hp} label={`Captain  ${state.hp} / ${state.maxHp}`} />
            <StatusChips statuses={c.statuses} block={c.block} />
          </View>
        </View>
        <HeatGauge heat={c.heat} redline={line} />
        {c.powers.tunedEngine + c.powers.ironNerve > 0 ? (
          <Text style={styles.powers}>
            {c.powers.tunedEngine ? `🔧 Tuned Engine ${c.powers.tunedEngine}  ` : ''}
            {c.powers.ironNerve ? `🧑‍🚀 Iron Nerve ${c.powers.ironNerve}` : ''}
          </Text>
        ) : null}
      </View>

      {/* Hand */}
      <ScrollView horizontal style={styles.hand} contentContainerStyle={styles.handContent} showsHorizontalScrollIndicator={false}>
        {c.hand.map((card) => (
          <CardView
            key={card.uid}
            defId={card.defId}
            width={cardW}
            showQuote
            disabled={!canPlay(state, card.uid)}
            onPress={() => dispatch({ type: 'PLAY_CARD', uid: card.uid })}
          />
        ))}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Button kind="secondary" label={`Draw ${c.drawPile.length}`} onPress={() => setPile({ title: 'Draw pile (shuffled)', cards: [...c.drawPile].sort((a, b) => a.defId.localeCompare(b.defId)) })} />
        <Button kind="secondary" label={`Discard ${c.discardPile.length}`} onPress={() => setPile({ title: 'Discard pile', cards: c.discardPile })} />
        <View style={{ flex: 1 }}>
          <Button label={c.heat >= line ? `End Turn (−${c.heat}!)` : 'End Turn'} onPress={() => dispatch({ type: 'END_TURN' })} />
        </View>
      </View>
      <Text style={styles.log} numberOfLines={1}>
        {state.log[state.log.length - 1]}
      </Text>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: flashColor, opacity: flash }]} />
      <CardListModal title={pile?.title ?? ''} cards={pile?.cards ?? null} onClose={() => setPile(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  floor: { color: colors.brass, fontFamily: serif, fontWeight: '700', fontSize: 13 },
  gearRow: { flexDirection: 'row', gap: 4 },
  gearIcon: { fontSize: 18 },
  enemyPanel: { height: 230, overflow: 'hidden', justifyContent: 'flex-end', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.panelEdge },
  intent: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    backgroundColor: '#000000aa',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.rust,
  },
  intentLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  intentText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  portrait: { position: 'absolute', top: 58, alignSelf: 'center', fontSize: 72 },
  popup: { position: 'absolute', top: 70, alignSelf: 'center', fontSize: 28, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 6 },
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
  energySub: { fontSize: 10, lineHeight: 12 },
  powers: { color: colors.textDim, fontSize: 11 },
  hand: { flexGrow: 0 },
  handContent: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 8, gap: 8 },
  footer: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, alignItems: 'center' },
  log: { color: colors.textDim, fontSize: 11, textAlign: 'center', padding: 6, fontStyle: 'italic' },
});
