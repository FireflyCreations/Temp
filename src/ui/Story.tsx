import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { CREW } from '../game/crew';
import { CONTRACT, MODIFIER } from '../game/daily';
import { ENEMIES, JOB_BOSS } from '../game/enemies';
import { findEvent } from '../game/encounters';
import { ROW_NAMES } from '../game/map';
import { GEAR } from '../game/gear';
import { JOBS, JOB_IDS } from '../game/jobs';
import { RANKS, unlockedJobs, type Profile } from '../game/progress';
import type { GameAction, GameState } from '../game/types';
import { EVENT_ART, GEAR_ART, JOB_ART } from './art';
import { Button } from './widgets';
import { colors, serif } from './theme';

type Props = { state: GameState; dispatch: (a: GameAction) => void };

/** A 16:9 story illustration sized in pixels (percent sizes stretch on web). */
export function Banner({ source, inset = 0 }: { source: ImageSourcePropType; inset?: number }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - 24 - inset;
  return <Image source={source} style={[styles.banner, { width: w, height: (w * 9) / 16 }]} resizeMode="cover" />;
}

/** Job (story) picker for the title screen. */
export function JobPicker({ profile, selected, onSelect }: { profile: Profile; selected: string; onSelect: (id: string) => void }) {
  const open = unlockedJobs(profile);
  const done = profile.jobsWon ?? [];
  return (
    <View style={{ gap: 8 }}>
      {JOB_IDS.map((id) => {
        const j = JOBS[id];
        const locked = !open.includes(id);
        const isSel = selected === id;
        return (
          <Pressable
            key={id}
            disabled={locked}
            onPress={() => onSelect(id)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSel, disabled: locked }}
            accessibilityLabel={`Job: ${j.title}${locked ? ', locked' : ''}`}
            style={[styles.job, isSel && styles.jobSel, locked && { opacity: 0.45 }]}
          >
            <Image source={JOB_ART[id]} style={styles.jobThumb} resizeMode="cover" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.jobTitle}>
                {j.title}
                {done.includes(id) ? <Text style={{ color: colors.brass }}>  ★ done</Text> : null}
              </Text>
              <Text style={styles.employer}>{j.employer}</Text>
              <Text style={styles.small}>{locked ? `Unlocks at rank ${RANKS[j.rank].name}` : j.pitch}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function BriefingScreen({ state, dispatch }: Props) {
  const job = JOBS[state.job];
  const crew = state.crew ? CREW[state.crew] : null;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Banner source={JOB_ART[job.id]} />
      <Text style={styles.kicker}>THE JOB</Text>
      <Text style={styles.title}>{job.title}</Text>
      <Text style={styles.employer}>Offered by {job.employer}</Text>
      <View style={styles.panel}>
        <Text style={styles.story}>{job.briefing}</Text>
      </View>
      <Text style={styles.tagline}>
        {crew ? `${crew.name} is riding with you. ` : ''}Ten legs of open sky between here and payday. Pick your own road, and
        at the end of it waits {ENEMIES[JOB_BOSS[job.id]].name}.
      </Text>
      {state.contract || state.modifiers.length ? (
        <View style={styles.panel}>
          {state.modifiers.map((m) => (
            <Text key={m} style={styles.small}>
              <Text style={styles.change}>{MODIFIER[m].name}: </Text>
              {MODIFIER[m].text}
            </Text>
          ))}
          {state.contract ? (
            <Text style={styles.small}>
              <Text style={styles.change}>Bounty contract, {CONTRACT[state.contract].name}: </Text>
              {CONTRACT[state.contract].text} (+{CONTRACT[state.contract].xp} Reputation)
            </Text>
          ) : null}
        </View>
      ) : null}
      <Button label="Take the job" onPress={() => dispatch({ type: 'BEGIN_JOB' })} />
    </ScrollView>
  );
}

export function EventScreen({ state, dispatch }: Props) {
  const job = JOBS[state.job];
  const ev = findEvent(state.event!.id);
  const story = state.event?.story ?? false;
  const fightComing = state.event?.fight != null;
  const outcome = state.event?.outcome ?? null;
  const changes = state.event?.changes ?? [];
  const gearId = state.event?.gear ?? null;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Banner source={EVENT_ART[ev.id]} />
      <Text style={styles.kicker}>
        {story ? job.title.toUpperCase() : 'ENCOUNTER'} · {ROW_NAMES[state.floor].toUpperCase()}
      </Text>
      <Text style={styles.title}>{ev.title}</Text>
      <View style={styles.panel}>
        <Text style={styles.story}>{ev.text}</Text>
      </View>

      {outcome === null ? (
        <>
          <Text style={styles.tagline}>
            HP {state.hp}/{state.maxHp} · {state.scrip} Scrip · Deck {state.deck.length} cards
          </Text>
          {ev.choices.map((c, i) => {
            const need = c.requires?.scrip ?? 0;
            const locked = state.scrip < need;
            return (
              <Pressable
                key={i}
                disabled={locked}
                onPress={() => dispatch({ type: 'CHOOSE_EVENT', choice: i })}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked }}
                accessibilityLabel={`${c.label}. ${c.hint}${locked ? `. Needs ${need} Scrip` : ''}`}
                style={({ pressed }) => [styles.choice, locked && { opacity: 0.4 }, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.choiceLabel}>{c.label}</Text>
                <Text style={styles.choiceHint}>
                  {c.hint}
                  {locked ? ` (needs ${need} Scrip)` : ''}
                </Text>
              </Pressable>
            );
          })}
        </>
      ) : (
        <>
          <View style={[styles.panel, styles.gold]}>
            {outcome.split('\n\n').map((para, i) => (
              <Text key={i} style={styles.story}>
                {para}
              </Text>
            ))}
          </View>
          {changes.length || gearId ? (
            <View style={styles.panel}>
              {changes.map((c) => (
                <Text key={c} style={styles.change}>
                  • {c}
                </Text>
              ))}
              {gearId ? (
                <View style={styles.gearRow}>
                  <Image source={GEAR_ART[gearId]} style={styles.gearImg} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.change}>Gear found: {GEAR[gearId].name}</Text>
                    <Text style={styles.small}>{GEAR[gearId].text}</Text>
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}
          <Button label={fightComing ? 'Draw!' : 'Ride on'} onPress={() => dispatch({ type: 'CONTINUE' })} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 40 },
  banner: { borderRadius: 14, borderWidth: 2, borderColor: colors.panelEdge },
  kicker: { color: colors.brass, fontWeight: '800', fontSize: 11, letterSpacing: 2, textAlign: 'center' },
  title: { color: colors.brass, fontSize: 28, fontWeight: '900', textAlign: 'center', fontFamily: serif },
  employer: { color: colors.textDim, fontSize: 12, fontStyle: 'italic', fontFamily: serif },
  tagline: { color: colors.textDim, textAlign: 'center', fontStyle: 'italic', fontFamily: serif },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 14, gap: 8, borderWidth: 1, borderColor: colors.panelEdge },
  gold: { borderColor: colors.brass, borderWidth: 2 },
  story: { color: colors.text, fontSize: 15, lineHeight: 23, fontFamily: serif },
  small: { color: colors.textDim, fontSize: 12, lineHeight: 16 },
  change: { color: colors.text, fontWeight: '800', fontSize: 14 },
  choice: { backgroundColor: colors.panel, borderRadius: 12, padding: 14, gap: 4, borderWidth: 2, borderColor: colors.rust },
  choiceLabel: { color: colors.text, fontSize: 16, fontWeight: '900', fontFamily: serif },
  choiceHint: { color: colors.brass, fontSize: 13, fontWeight: '700' },
  job: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.panel,
    borderRadius: 12,
    padding: 8,
    borderWidth: 2,
    borderColor: colors.panelEdge,
    alignItems: 'center',
  },
  jobSel: { borderColor: colors.brass, borderWidth: 3 },
  jobThumb: { width: 96, height: 64, borderRadius: 8 },
  jobTitle: { color: colors.text, fontWeight: '900', fontFamily: serif, fontSize: 15 },
  gearRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  gearImg: { width: 56, height: 56, borderRadius: 8 },
});
