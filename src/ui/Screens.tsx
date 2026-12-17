import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MAP_ROWS, ROW_NAMES } from '../game/map';
import { REST_HEAL_FRACTION } from '../game/engine';
import { GEAR } from '../game/gear';
import type { GameAction, GameState } from '../game/types';
import { GEAR_ART, SCREEN_ART } from './art';
import { CardView } from './CardView';
import { Banner } from './Story';
import { Button, CardListModal } from './widgets';
import type { Tip } from './Run';
import { colors, serif } from './theme';
import { Coach } from './Tutorial';

type Props = { state: GameState; dispatch: (a: GameAction) => void };

function useContentWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, 520);
}

export function RewardScreen({ state, dispatch, tip }: Props & { tip?: Tip }) {
  const w = useContentWidth();
  const [showDeck, setShowDeck] = useState(false);
  const cardW = Math.min(150, (w - 24 - 16) / 3);
  const gear = state.newGear ? GEAR[state.newGear] : null;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {tip ? (
        <Coach
          text={'You won! Now pick one card to add to your deck. Tap the one you like, or Skip if none of them look good.\n\nThat is the whole game: win fights, grow your deck, reach the boss.'}
          nextLabel="Got it"
          onNext={tip.onDone}
          onSkip={tip.onSkip}
        />
      ) : null}
      <Text style={styles.title2}>Salvage</Text>
      <Text style={styles.tagline}>
        HP {state.hp}/{state.maxHp} · {ROW_NAMES[state.floor]}, leg {state.floor + 1} of {MAP_ROWS}
      </Text>
      {state.scripGained > 0 ? (
        <Text style={styles.scrip}>
          +{state.scripGained} Scrip (you have {state.scrip})
        </Text>
      ) : null}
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
  const heal = Math.round(state.maxHp * (state.wanted >= 3 ? 0.2 : REST_HEAL_FRACTION));
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Banner source={SCREEN_ART.rest} />
      <Text style={styles.title2}>Quiet Night</Text>
      <Text style={styles.tagline}>
        {ROW_NAMES[state.floor]}. Engines off, stars out. A rare quiet night{state.floor >= MAP_ROWS - 2 ? ' before the showdown' : ''}.
      </Text>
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

const styles = StyleSheet.create({
  page: { padding: 12, gap: 12, alignItems: 'stretch', width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 40 },
  hero: { borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: colors.brass },
  title: { color: colors.brass, fontSize: 40, fontWeight: '900', textAlign: 'center', fontFamily: serif, letterSpacing: 4 },
  scrip: { color: colors.scrip, fontWeight: '900', textAlign: 'center', fontSize: 15 },
  title2: { color: colors.brass, fontSize: 28, fontWeight: '900', textAlign: 'center', fontFamily: serif },
  tagline: { color: colors.textDim, textAlign: 'center', fontStyle: 'italic', fontFamily: serif },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: colors.panelEdge },
  h2: { color: colors.text, fontSize: 16, fontWeight: '800', fontFamily: serif },
  p: { color: colors.text, fontSize: 14, lineHeight: 20 },
  b: { fontWeight: '900' },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  gearFound: { flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: colors.brass },
  gearBig: { width: 64, height: 64, borderRadius: 10, borderWidth: 1, borderColor: colors.brass },
});
