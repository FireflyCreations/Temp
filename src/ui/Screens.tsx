import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { HOT_BONUS, HOT_THRESHOLD, REDLINE } from '../game/cards';
import { FLOOR_NAMES, RUN_MAP } from '../game/enemies';
import { REST_HEAL_FRACTION } from '../game/engine';
import { GEAR } from '../game/gear';
import type { GameAction, GameState } from '../game/types';
import { GEAR_ART, SCREEN_ART } from './art';
import { CardView } from './CardView';
import { Button, CardListModal } from './widgets';
import { colors, serif } from './theme';

type Props = { state: GameState; dispatch: (a: GameAction) => void };

function useContentWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, 520);
}

export function TitleScreen({ dispatch }: Props) {
  const w = useContentWidth();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.hero}>
        <Image source={SCREEN_ART.title} style={{ width: w - 28, height: ((w - 28) * 9) / 16 }} resizeMode="cover" />
      </View>
      <Text style={styles.title}>RIMRUNNERS</Text>
      <Text style={styles.tagline}>A frontier deck builder. Seven stops. One busted freighter.</Text>

      <View style={styles.panel}>
        <Text style={styles.h2}>How to play</Text>
        <Text style={styles.p}>• Each turn you get 3 Energy and draw 5 cards. Tap a card to play it.</Text>
        <Text style={styles.p}>• The enemy shows what it will do next. Use Block to soak its attacks.</Text>
        <Text style={styles.p}>
          • <Text style={styles.b}>Heat</Text> is your engine running hot. At {HOT_THRESHOLD}+ Heat you're{' '}
          <Text style={[styles.b, { color: colors.heatHot }]}>Hot</Text>: every attack hit deals +{HOT_BONUS}.
        </Text>
        <Text style={styles.p}>
          • End your turn at <Text style={[styles.b, { color: colors.heatRed }]}>{REDLINE}+ Heat</Text> and you{' '}
          <Text style={styles.b}>Overheat</Text>: you take damage equal to your Heat, straight through Block.{' '}
          <Text style={styles.b}>Vent</Text> cards cash Heat in before that happens.
        </Text>
        <Text style={styles.p}>• Win a fight, pick a new card. Beat an elite, find Gear. Reach the Marshal and take him down.</Text>
      </View>

      <Button label="Fire up the engine" onPress={() => dispatch({ type: 'START_RUN', seed: Date.now() % 2147483647 })} />
    </ScrollView>
  );
}

export function RewardScreen({ state, dispatch }: Props) {
  const w = useContentWidth();
  const [showDeck, setShowDeck] = useState(false);
  const cardW = Math.min(150, (w - 24 - 16) / 3);
  const gear = state.newGear ? GEAR[state.newGear] : null;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.title2}>Salvage</Text>
      <Text style={styles.tagline}>
        HP {state.hp}/{state.maxHp} · Next: {FLOOR_NAMES[state.floor + 1]}
      </Text>
      {gear ? (
        <View style={[styles.panel, styles.gearFound]}>
          <Image source={GEAR_ART[gear.id]} style={styles.gearBig} />
          <View style={{ flex: 1 }}>
            <Text style={styles.h2}>Gear found: {gear.name}</Text>
            <Text style={styles.p}>{gear.text}</Text>
          </View>
        </View>
      ) : null}
      <Text style={styles.h2}>Choose a card for your deck</Text>
      <View style={styles.row}>
        {state.rewardOptions.map((id) => (
          <CardView key={id} defId={id} width={cardW} showQuote onPress={() => dispatch({ type: 'PICK_REWARD', defId: id })} />
        ))}
      </View>
      <View style={styles.row}>
        <Button kind="secondary" label={`View deck (${state.deck.length})`} onPress={() => setShowDeck(true)} />
        <Button kind="secondary" label="Skip" onPress={() => dispatch({ type: 'PICK_REWARD', defId: null })} />
      </View>
      <CardListModal title="Your deck" cards={showDeck ? state.deck : null} onClose={() => setShowDeck(false)} />
    </ScrollView>
  );
}

export function RestScreen({ state, dispatch }: Props) {
  const [removing, setRemoving] = useState(false);
  const heal = Math.round(state.maxHp * REST_HEAL_FRACTION);
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Image source={SCREEN_ART.rest} style={styles.banner} resizeMode="cover" />
      <Text style={styles.title2}>{FLOOR_NAMES[state.floor]}</Text>
      <Text style={styles.tagline}>Engines off. Stars out. One last quiet night before Bastion Prime.</Text>
      <View style={styles.panel}>
        <Text style={styles.p}>
          HP {state.hp}/{state.maxHp}
        </Text>
      </View>
      <Button label={`Patch up the crew (+${heal} HP)`} onPress={() => dispatch({ type: 'REST', choice: 'heal' })} />
      <View style={{ height: 10 }} />
      <Button kind="secondary" label="Toss a card out the airlock" onPress={() => setRemoving(true)} />
      <CardListModal
        title="Tap a card to remove it"
        cards={removing ? state.deck : null}
        onClose={() => setRemoving(false)}
        onPick={(uid) => {
          setRemoving(false);
          dispatch({ type: 'REST', choice: 'remove', uid });
        }}
      />
    </ScrollView>
  );
}

export function EndScreen({ state, dispatch }: Props) {
  const won = state.phase === 'victory';
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Image source={won ? SCREEN_ART.victory : SCREEN_ART.defeat} style={styles.banner} resizeMode="cover" />
      <Text style={styles.title2}>{won ? 'Free and clear' : 'Lost in the black'}</Text>
      <Text style={styles.tagline}>
        {won
          ? 'Marshal Kade is drifting home in an escape pod. The Tumbleweed flies free.'
          : `The Tumbleweed went down at stop ${state.floor + 1} of ${RUN_MAP.length}: ${FLOOR_NAMES[state.floor]}.`}
      </Text>
      <View style={styles.panel}>
        <Text style={styles.p}>Deck size: {state.deck.length}</Text>
        <Text style={styles.p}>Gear: {state.gear.length ? state.gear.map((g) => GEAR[g].name).join(', ') : 'none'}</Text>
      </View>
      <Button label="Fly again" onPress={() => dispatch({ type: 'START_RUN', seed: Date.now() % 2147483647 })} />
      <View style={{ height: 10 }} />
      <Button kind="secondary" label="Title screen" onPress={() => dispatch({ type: 'TO_TITLE' })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 12, alignItems: 'stretch', width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 40 },
  hero: { borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: colors.brass },
  title: { color: colors.brass, fontSize: 40, fontWeight: '900', textAlign: 'center', fontFamily: serif, letterSpacing: 4 },
  title2: { color: colors.brass, fontSize: 28, fontWeight: '900', textAlign: 'center', fontFamily: serif },
  tagline: { color: colors.textDim, textAlign: 'center', fontStyle: 'italic', fontFamily: serif },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: colors.panelEdge },
  h2: { color: colors.text, fontSize: 16, fontWeight: '800', fontFamily: serif },
  p: { color: colors.text, fontSize: 14, lineHeight: 20 },
  b: { fontWeight: '900' },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  gearFound: { flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: colors.brass },
  gearBig: { width: 64, height: 64, borderRadius: 10, borderWidth: 1, borderColor: colors.brass },
  banner: { width: '100%', aspectRatio: 16 / 9, borderRadius: 14, borderWidth: 2, borderColor: colors.brass },
});
