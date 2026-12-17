import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CONTRACT, MODIFIER } from '../game/daily';
import { ENEMIES, JOB_BOSS } from '../game/enemies';
import { reachable } from '../game/engine';
import { GEAR } from '../game/gear';
import { JOBS } from '../game/jobs';
import { MAP_ROWS, NODE_LABEL, ROW_NAMES, STORY_ROWS } from '../game/map';
import type { GameAction, GameState, NodeKind } from '../game/types';
import { GEAR_ART, SCREEN_ART } from './art';
import { CardView } from './CardView';
import { Banner } from './Story';
import { Coach } from './Tutorial';
import { Bar, Button, CardListModal } from './widgets';
import { colors, serif } from './theme';

type Props = { state: GameState; dispatch: (a: GameAction) => void };

/** A one-off tutorial tip: what dismissing or skipping it does. */
export type Tip = { onDone: () => void; onSkip: () => void };

const NODE_COLOR: Record<NodeKind, string> = {
  fight: '#b8432f',
  elite: '#e0a943',
  event: '#4fa3d9',
  shop: '#9fd27a',
  rest: '#3f7a6a',
  boss: '#ff3b2f',
};

/** Short marks drawn inside the map nodes. */
const NODE_MARK: Record<NodeKind, string> = {
  fight: 'F',
  elite: 'E',
  event: '?',
  shop: '$',
  rest: 'R',
  boss: 'B',
};

const NODE_HINT: Record<NodeKind, string> = {
  fight: 'A fight. Win a card and some Scrip.',
  elite: 'A tough elite with a random trait. Pays well and drops Gear.',
  event: 'A random encounter. Could be anything.',
  shop: 'A trader: buy cards and Gear, remove a card, or heal.',
  rest: 'Rest: heal, or remove a card.',
  boss: 'The final showdown.',
};

/** HP, Scrip, Gear and deck, shown on the map and at traders. */
export function RunHud({ state, onDeck }: { state: GameState; onDeck: () => void }) {
  return (
    <View style={styles.hud}>
      <View style={{ flex: 1, gap: 4 }}>
        <Bar value={state.hp} max={state.maxHp} color={colors.hp} label={`HP ${state.hp} / ${state.maxHp}`} />
        <View style={styles.hudRow}>
          <Text style={styles.scrip}>{state.scrip} Scrip</Text>
          <View style={styles.gearRow}>
            {state.gear.map((g) => (
              <Image key={g} source={GEAR_ART[g]} style={styles.gearIcon} accessibilityLabel={GEAR[g].name} />
            ))}
          </View>
        </View>
      </View>
      <Button kind="secondary" label={`Deck ${state.deck.length}`} onPress={onDeck} />
    </View>
  );
}

const ROW_H = 78;
const NODE = 46;

export function MapScreen({ state, dispatch, tip }: Props & { tip?: Tip }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - 24;
  const [showDeck, setShowDeck] = useState(false);
  const [peek, setPeek] = useState<NodeKind | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const open = reachable(state);
  const nextRow = state.pos ? state.pos.row + 1 : 0;
  const laneX = (col: number) => (w * (2 * col + 1)) / 6;
  const rowY = (row: number) => row * ROW_H + ROW_H / 2;
  const job = JOBS[state.job];
  const contract = state.contract ? CONTRACT[state.contract] : null;

  // Keep the next choice in view.
  useEffect(() => {
    const y = Math.max(0, rowY(nextRow) - 200);
    const t = setTimeout(() => scroll.current?.scrollTo({ y, animated: true }), 50);
    return () => clearTimeout(t);
  }, [nextRow]);

  const lines: React.ReactNode[] = [];
  state.map.forEach((row, r) =>
    row.forEach((node, col) => {
      if (!node) return;
      for (const next of node.next) {
        if (!state.map[r + 1]?.[next]) continue;
        const x1 = laneX(col);
        const y1 = rowY(r);
        const x2 = laneX(next);
        const y2 = rowY(r + 1);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const travelled = state.path[r] === col && state.path[r + 1] === next;
        lines.push(
          <View
            key={`${r}-${col}-${next}`}
            style={{
              position: 'absolute',
              left: (x1 + x2) / 2 - len / 2,
              top: (y1 + y2) / 2 - 1.5,
              width: len,
              height: travelled ? 4 : 2,
              backgroundColor: travelled ? colors.brass : '#ffffff26',
              transform: [{ rotate: `${angle}rad` }],
            }}
          />,
        );
      }
    }),
  );

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Text style={styles.kicker}>{job.title.toUpperCase()}</Text>
        <RunHud state={state} onDeck={() => setShowDeck(true)} />
        {contract ? (
          <Text style={styles.small}>
            <Text style={styles.b}>Contract: {contract.name}.</Text> {contract.text} (+{contract.xp} Reputation)
          </Text>
        ) : null}
        {state.modifiers.length ? (
          <Text style={styles.small}>
            <Text style={styles.b}>{state.daily ? 'Daily Run' : 'Modifiers'}:</Text> {state.modifiers.map((m) => MODIFIER[m].name).join(', ')}
          </Text>
        ) : null}
      </View>

      {tip ? (
        <View style={{ paddingHorizontal: 12, paddingTop: 6 }}>
          <Coach
            text={'This is the map. You start at the top and work your way down to the boss.\n\nTap a glowing stop to travel there. F is a fight, ? is a surprise, $ is a shop, R is a rest stop.'}
            nextLabel="Got it"
            onNext={tip.onDone}
            onSkip={tip.onSkip}
          />
        </View>
      ) : null}
      <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
        <View style={{ width: w, height: MAP_ROWS * ROW_H }}>
          {lines}
          {state.map.map((row, r) =>
            row.map((node, col) => {
              if (!node) return null;
              const here = state.pos?.row === r && state.pos.col === col;
              const visited = state.path[r] === col;
              const canGo = r === nextRow && open.includes(col);
              const past = r < nextRow && !visited;
              const kind = node.kind;
              const size = kind === 'boss' ? NODE + 14 : NODE;
              return (
                <Pressable
                  key={`${r}-${col}`}
                  disabled={!canGo}
                  onPress={() => dispatch({ type: 'CHOOSE_NODE', col })}
                  onLongPress={() => setPeek(kind)}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !canGo }}
                  accessibilityLabel={`${NODE_LABEL[kind]}, ${ROW_NAMES[r]}${canGo ? ', available' : ''}`}
                  style={[
                    styles.node,
                    {
                      left: laneX(col) - size / 2,
                      top: rowY(r) - size / 2,
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: visited ? NODE_COLOR[kind] : colors.panel,
                      borderColor: canGo ? colors.brass : NODE_COLOR[kind],
                      borderWidth: canGo ? 4 : here ? 3 : 2,
                      opacity: past ? 0.3 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.mark, { color: visited ? colors.bg : NODE_COLOR[kind] }]}>{NODE_MARK[kind]}</Text>
                </Pressable>
              );
            }),
          )}
          {state.map.map((_, r) => (
            <View key={r} pointerEvents="none" style={[styles.rowNameWrap, { top: rowY(r) + (r === MAP_ROWS - 1 ? NODE / 2 + 9 : NODE / 2 + 2) }]}>
              <Text style={styles.rowName}>
                {r === MAP_ROWS - 1 ? ENEMIES[JOB_BOSS[state.job]].name : ROW_NAMES[r]}
                {STORY_ROWS.includes(r) ? '  ·  story' : ''}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.legend}>
        {(Object.keys(NODE_MARK) as NodeKind[]).map((k) => (
          <Pressable key={k} onPress={() => setPeek(peek === k ? null : k)} style={styles.legendItem} accessibilityRole="button">
            <View style={[styles.legendDot, { borderColor: NODE_COLOR[k] }]}>
              <Text style={[styles.legendMark, { color: NODE_COLOR[k] }]}>{NODE_MARK[k]}</Text>
            </View>
            <Text style={styles.legendText}>{NODE_LABEL[k]}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>{peek ? NODE_HINT[peek] : 'Tap a glowing stop to travel there. Story beats play after the rows marked "story".'}</Text>
      <CardListModal title="Your deck" cards={showDeck ? state.deck : null} onClose={() => setShowDeck(false)} />
    </View>
  );
}

export function ShopScreen({ state, dispatch }: Props) {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520);
  const cardW = Math.min(140, (w - 24 - 16) / 3);
  const [showDeck, setShowDeck] = useState(false);
  const [removing, setRemoving] = useState(false);
  const shop = state.shop!;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Banner source={SCREEN_ART.trader} />
      <Text style={styles.title}>Trading Post</Text>
      <Text style={styles.tagline}>&quot;Cash only. No credit, no haggling, no questions.&quot;</Text>
      <RunHud state={state} onDeck={() => setShowDeck(true)} />

      <Text style={styles.h2}>Cards</Text>
      <View style={styles.cards}>
        {shop.cards.map((c, i) => {
          const afford = state.scrip >= c.price;
          return (
            <View key={c.id} style={{ alignItems: 'center', gap: 4, opacity: c.sold ? 0.3 : 1 }}>
              <CardView defId={c.id} width={cardW} disabled={c.sold || !afford} onPress={c.sold || !afford ? undefined : () => dispatch({ type: 'BUY_CARD', index: i })} />
              <Text style={[styles.price, !afford && !c.sold && { color: colors.hp }]}>{c.sold ? 'SOLD' : `${c.price} Scrip`}</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.h2}>Gear</Text>
      {shop.gear.map((g, i) => {
        const def = GEAR[g.id];
        const afford = state.scrip >= g.price;
        return (
          <View key={g.id} style={[styles.panel, styles.gearItem, g.sold && { opacity: 0.35 }]}>
            <Image source={GEAR_ART[g.id]} style={styles.gearImg} />
            <View style={{ flex: 1 }}>
              <Text style={styles.b2}>{def.name}</Text>
              <Text style={styles.small}>{def.text}</Text>
            </View>
            <Button
              kind={afford && !g.sold ? 'primary' : 'secondary'}
              disabled={g.sold || !afford}
              label={g.sold ? 'Sold' : `${g.price}`}
              onPress={() => dispatch({ type: 'BUY_GEAR', index: i })}
            />
          </View>
        );
      })}

      <Text style={styles.h2}>Services</Text>
      <View style={styles.row}>
        <Button
          kind="secondary"
          disabled={shop.removed || state.scrip < shop.removePrice}
          label={shop.removed ? 'Card removed' : `Remove a card (${shop.removePrice})`}
          onPress={() => setRemoving(true)}
        />
        <Button
          kind="secondary"
          disabled={shop.healed || state.scrip < shop.healPrice}
          label={shop.healed ? 'Patched up' : `Heal 20 HP (${shop.healPrice})`}
          onPress={() => dispatch({ type: 'SHOP_HEAL' })}
        />
      </View>
      <Button label="Back on the road" onPress={() => dispatch({ type: 'LEAVE_SHOP' })} />

      <CardListModal title="Your deck" cards={showDeck ? state.deck : null} onClose={() => setShowDeck(false)} />
      <CardListModal
        title="Tap a card to remove it"
        cards={removing ? state.deck : null}
        onClose={() => setRemoving(false)}
        onPick={(uid) => {
          setRemoving(false);
          dispatch({ type: 'SHOP_REMOVE', uid });
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  top: { paddingHorizontal: 12, paddingTop: 8, gap: 6 },
  page: { padding: 12, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 40 },
  kicker: { color: colors.brass, fontWeight: '800', fontSize: 11, letterSpacing: 2, textAlign: 'center' },
  title: { color: colors.brass, fontSize: 28, fontWeight: '900', textAlign: 'center', fontFamily: serif },
  tagline: { color: colors.textDim, textAlign: 'center', fontStyle: 'italic', fontFamily: serif },
  h2: { color: colors.text, fontSize: 16, fontWeight: '800', fontFamily: serif },
  b: { fontWeight: '900', color: colors.text },
  b2: { fontWeight: '800', color: colors.text, fontSize: 14 },
  small: { color: colors.textDim, fontSize: 12, lineHeight: 16 },
  hud: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.panel, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: colors.panelEdge },
  hudRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scrip: { color: colors.scrip, fontWeight: '900', fontSize: 13 },
  gearRow: { flexDirection: 'row', gap: 3, flexWrap: 'wrap', justifyContent: 'flex-end', flex: 1 },
  gearIcon: { width: 22, height: 22, borderRadius: 5, borderWidth: 1, borderColor: colors.brass },
  node: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  mark: { fontSize: 18, fontWeight: '900', fontFamily: serif },
  rowNameWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  rowName: { color: colors.textDim, fontSize: 9, letterSpacing: 1, backgroundColor: colors.bg, paddingHorizontal: 6, borderRadius: 6, overflow: 'hidden' },
  legend: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8, paddingTop: 6, borderTopWidth: 1, borderColor: colors.panelEdge },
  legendItem: { alignItems: 'center', gap: 2 },
  legendDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  legendMark: { fontSize: 12, fontWeight: '900' },
  legendText: { color: colors.textDim, fontSize: 9 },
  hint: { color: colors.textDim, fontSize: 11, textAlign: 'center', padding: 6, fontStyle: 'italic' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  price: { color: colors.scrip, fontWeight: '900', fontSize: 13 },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: colors.panelEdge },
  gearItem: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  gearImg: { width: 52, height: 52, borderRadius: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
});
