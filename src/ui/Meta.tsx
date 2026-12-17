import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CARDS, HOT_BONUS, HOT_THRESHOLD, REDLINE, cardsUnlockedAt } from '../game/cards';
import { CREW, CREW_IDS } from '../game/crew';
import { CONTRACT, MODIFIER, dailySetup } from '../game/daily';
import { ENEMIES, JOB_BOSS } from '../game/enemies';
import { MAP_ROWS, ROW_NAMES } from '../game/map';
import { WANTED_LEVELS } from '../game/engine';
import { GEAR } from '../game/gear';
import { JOBS } from '../game/jobs';
import {
  ACHIEVEMENTS,
  dailyAvailable,
  RANKS,
  crewUnlockRank,
  lockedCards,
  rankIndex,
  unlockedCrew,
  unlockedJobs,
  type Profile,
  type RunReward,
} from '../game/progress';
import type { GameAction, GameState } from '../game/types';
import { CREW_ART, SCREEN_ART } from './art';
import { Banner, JobPicker } from './Story';
import { Bar, Button } from './widgets';
import { colors, serif } from './theme';

function useContentWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, 520);
}

function RankPanel({ profile }: { profile: Profile }) {
  const r = rankIndex(profile.xp);
  const next = RANKS[r + 1];
  const from = RANKS[r].xp;
  return (
    <View style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={styles.h2}>Rank: {RANKS[r].name}</Text>
        <Text style={styles.dim}>{profile.xp} Reputation</Text>
      </View>
      {next ? (
        <>
          <Bar value={profile.xp - from} max={next.xp - from} color={colors.brass} label={`${profile.xp - from} / ${next.xp - from} to ${next.name}`} />
          <Text style={styles.small}>Next unlock: {next.unlocks}</Text>
        </>
      ) : (
        <Text style={styles.small}>Top rank reached. Chase the achievements and Wanted Level 5.</Text>
      )}
    </View>
  );
}

function CrewPicker({ profile, selected, onSelect }: { profile: Profile; selected: string; onSelect: (id: string) => void }) {
  const w = useContentWidth();
  const tileW = (w - 24 - 10) / 2;
  const open = unlockedCrew(profile);
  return (
    <View style={styles.grid}>
      {CREW_IDS.map((id) => {
        const c = CREW[id];
        const locked = !open.includes(id);
        const isSel = selected === id;
        return (
          <Pressable
            key={id}
            disabled={locked}
            onPress={() => onSelect(id)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSel, disabled: locked }}
            accessibilityLabel={`${c.name}, ${c.role}${locked ? ', locked' : ''}`}
            style={[styles.crewTile, { width: tileW }, isSel && styles.crewSelected, locked && { opacity: 0.45 }]}
          >
            <Image source={CREW_ART[id]} style={{ width: '100%', height: tileW * 0.8 }} resizeMode="cover" />
            <View style={styles.crewBody}>
              <Text style={styles.crewName}>{c.name}</Text>
              <Text style={styles.crewRole}>{c.role.toUpperCase()}</Text>
              {locked ? (
                <Text style={styles.small}>Unlocks at rank {crewUnlockRank(id).name}</Text>
              ) : (
                <>
                  <Text style={styles.small}>
                    <Text style={styles.b}>{c.passiveName}:</Text> {c.passiveText}
                  </Text>
                  <Text style={styles.small}>Cards: {c.cards.map((k) => CARDS[k].name).join(', ')}</Text>
                </>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function WantedPicker({ profile, value, onChange }: { profile: Profile; value: number; onChange: (n: number) => void }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.h2}>Wanted Level</Text>
      <View style={styles.chips}>
        {WANTED_LEVELS.map((lvl, i) => {
          const locked = i > profile.maxWanted;
          return (
            <Pressable
              key={i}
              disabled={locked}
              onPress={() => onChange(i)}
              accessibilityRole="button"
              accessibilityLabel={`Wanted level ${i}${locked ? ', locked' : ''}`}
              style={[styles.chip, value === i && styles.chipOn, locked && { opacity: 0.35 }]}
            >
              <Text style={[styles.chipText, value === i && { color: colors.ink }]}>{i}</Text>
            </Pressable>
          );
        })}
      </View>
      {WANTED_LEVELS.slice(1, value + 1).map((lvl, i) => (
        <Text key={i} style={styles.small}>
          <Text style={styles.b}>{i + 1}. {lvl.name}:</Text> {lvl.text}
        </Text>
      ))}
      {value === 0 ? <Text style={styles.small}>Standard run. Win to unlock Wanted Level 1.</Text> : null}
    </View>
  );
}

function AchievementsModal({ profile, visible, onClose }: { profile: Profile; visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBg}>
        <View style={styles.modalSheet}>
          <View style={styles.rowBetween}>
            <Text style={styles.h2}>
              Achievements {profile.achievements.length}/{ACHIEVEMENTS.length}
            </Text>
            <Button label="Close" kind="secondary" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
            {ACHIEVEMENTS.map((a) => {
              const got = profile.achievements.includes(a.id);
              return (
                <View key={a.id} style={[styles.ach, got && styles.achGot]}>
                  <Text style={[styles.achMark, got && { color: colors.brass }]}>{got ? '★' : '☆'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.b2}>{a.name}</Text>
                    <Text style={styles.small}>{a.text}</Text>
                  </View>
                  <Text style={styles.dim}>+{a.xp}</Text>
                </View>
              );
            })}
            <Text style={[styles.small, { marginTop: 8 }]}>
              Runs: {profile.runs} · Wins: {profile.wins} · Best Wanted Level won: {profile.bestWanted < 0 ? 'none' : profile.bestWanted}
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DailyPanel({ profile, dispatch }: { profile: Profile; dispatch: (a: GameAction) => void }) {
  const d = dailySetup();
  const open = dailyAvailable(profile);
  const streak = profile.dailyStreak ?? 0;
  return (
    <View style={[styles.panel, open && styles.gold]}>
      <Banner source={SCREEN_ART.daily} inset={28} />
      <View style={styles.rowBetween}>
        <Text style={styles.h2}>Daily Run</Text>
        <Text style={styles.dim}>{d.key}</Text>
      </View>
      <Text style={styles.small}>
        Same map, crew and twists for everyone today. All cards unlocked. Once per day.
      </Text>
      <Text style={styles.p}>
        <Text style={styles.b}>{JOBS[d.job].title}</Text> with <Text style={styles.b}>{CREW[d.crew].name}</Text>
      </Text>
      {d.modifiers.map((m) => (
        <Text key={m} style={styles.small}>
          <Text style={styles.b}>{MODIFIER[m].name}:</Text> {MODIFIER[m].text}
        </Text>
      ))}
      <Text style={styles.small}>
        {streak > 0 ? `Streak: ${streak} day${streak === 1 ? '' : 's'}. ` : ''}Reward: 25 Reputation plus a streak bonus, +50 if you win.
      </Text>
      <Button
        label={open ? 'Ride the daily' : 'Done for today. Back tomorrow.'}
        disabled={!open}
        onPress={() =>
          dispatch({
            type: 'START_RUN',
            seed: d.seed,
            crew: d.crew,
            job: d.job,
            wanted: 0,
            lockedCards: [],
            modifiers: d.modifiers,
            daily: true,
          })
        }
      />
    </View>
  );
}

export function TitleScreen({
  profile,
  dispatch,
  onReplayTutorial,
}: {
  profile: Profile;
  dispatch: (a: GameAction) => void;
  onReplayTutorial: () => void;
}) {
  const w = useContentWidth();
  const open = unlockedCrew(profile);
  const [crew, setCrew] = useState(open[0]);
  const [wanted, setWanted] = useState(profile.maxWanted);
  const [showAch, setShowAch] = useState(false);
  const [showRules, setShowRules] = useState(profile.runs === 0);
  const legend = rankIndex(profile.xp) >= RANKS.length - 1;
  const crewOk = open.includes(crew) ? crew : open[0];
  const jobsOpen = unlockedJobs(profile);
  const [job, setJob] = useState(jobsOpen[jobsOpen.length - 1]);
  const jobOk = jobsOpen.includes(job) ? job : jobsOpen[0];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={[styles.hero, legend && styles.heroGold]}>
        <Image source={SCREEN_ART.title} style={{ width: w - 28, height: ((w - 28) * 9) / 16 }} resizeMode="cover" />
      </View>
      <Text style={styles.title}>RIMRUNNERS</Text>
      <Text style={styles.tagline}>A frontier deck builder. Pick your road. One busted freighter.</Text>

      <RankPanel profile={profile} />

      <DailyPanel profile={profile} dispatch={dispatch} />

      <Text style={styles.h2}>Choose a job</Text>
      <JobPicker profile={profile} selected={jobOk} onSelect={setJob} />

      <Text style={styles.h2}>Choose your crew</Text>
      <CrewPicker profile={profile} selected={crewOk} onSelect={setCrew} />

      <WantedPicker profile={profile} value={Math.min(wanted, profile.maxWanted)} onChange={setWanted} />

      <Button
        label="Fire up the engine"
        onPress={() =>
          dispatch({
            type: 'START_RUN',
            seed: Date.now() % 2147483647,
            crew: crewOk,
            job: jobOk,
            wanted: Math.min(wanted, profile.maxWanted),
            lockedCards: lockedCards(profile),
          })
        }
      />
      <View style={styles.row}>
        <Button kind="secondary" label={`Achievements ${profile.achievements.length}/${ACHIEVEMENTS.length}`} onPress={() => setShowAch(true)} />
        <Button kind="secondary" label={showRules ? 'Hide rules' : 'How to play'} onPress={() => setShowRules(!showRules)} />
      </View>

      {showRules ? (
        <View style={styles.panel}>
          <Text style={styles.h2}>How to play</Text>
          {profile.tutorialDone ? (
            <Button kind="secondary" label="Replay the tutorial on your next run" onPress={onReplayTutorial} />
          ) : (
            <Text style={styles.small}>Your next run starts with a step-by-step tutorial.</Text>
          )}
          <Text style={styles.p}>• Each turn you get 3 Energy and draw 5 cards. Tap a card to play it.</Text>
          <Text style={styles.p}>• The enemy shows what it will do next. Use Block to soak its attacks.</Text>
          <Text style={styles.p}>
            • <Text style={styles.b}>Heat</Text> is your engine running hot. At {HOT_THRESHOLD}+ Heat you&apos;re{' '}
            <Text style={[styles.b, { color: colors.heatHot }]}>Hot</Text>: every attack hit deals +{HOT_BONUS}.
          </Text>
          <Text style={styles.p}>
            • End your turn at <Text style={[styles.b, { color: colors.heatRed }]}>{REDLINE}+ Heat</Text> and you{' '}
            <Text style={styles.b}>Overheat</Text>: you take damage equal to your Heat, straight through Block.{' '}
            <Text style={styles.b}>Vent</Text> cards cash Heat in before that happens.
          </Text>
          <Text style={styles.p}>
            • Pick your road on the <Text style={styles.b}>map</Text>: fights, elites, random encounters, traders and rest stops. Each
            job ends with its own boss.
          </Text>
          <Text style={styles.p}>
            • Win fights for new cards and <Text style={styles.b}>Scrip</Text>. Elites drop Gear. Spend Scrip at traders on cards,
            Gear, healing, or removing a card.
          </Text>
          <Text style={styles.p}>• Each run comes with a bounty contract: a side goal worth bonus Reputation.</Text>
          <Text style={styles.p}>
            • Every run earns <Text style={styles.b}>Reputation</Text>, win or lose. Rank up to unlock crew, jobs and new cards. Win to raise
            your <Text style={styles.b}>Wanted Level</Text> for a tougher chase.
          </Text>
        </View>
      ) : null}

      <AchievementsModal profile={profile} visible={showAch} onClose={() => setShowAch(false)} />
    </ScrollView>
  );
}

export function EndScreen({
  state,
  reward,
  dispatch,
  onFlyAgain,
}: {
  state: GameState;
  reward: RunReward | null;
  dispatch: (a: GameAction) => void;
  onFlyAgain: () => void;
}) {
  const won = state.phase === 'victory';
  const total = reward?.xpLines.reduce((a, l) => a + l.xp, 0) ?? 0;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Banner source={won ? SCREEN_ART.victory : SCREEN_ART.defeat} />
      <Text style={styles.title2}>{won ? 'Free and clear' : 'Lost in the black'}</Text>
      <Text style={styles.tagline}>
        {won
          ? `${JOBS[state.job].title}: job done.`
          : `${JOBS[state.job].title}: the Tumbleweed went down on leg ${state.floor + 1} of ${MAP_ROWS}, ${
              state.floor === MAP_ROWS - 1 ? `facing ${ENEMIES[JOB_BOSS[state.job]].name}` : ROW_NAMES[state.floor]
            }.`}
        {state.daily ? ' (Daily Run)' : ''}
      </Text>
      <View style={styles.panel}>
        <Text style={styles.story}>{won ? JOBS[state.job].victory : JOBS[state.job].defeat}</Text>
      </View>

      {reward?.rankUp ? (
        <View style={[styles.panel, styles.gold]}>
          <Text style={styles.h2}>Rank up: {reward.rankUp.name}!</Text>
          <Text style={styles.p}>{reward.rankUp.unlocks}</Text>
          {cardsUnlockedAt(RANKS.findIndex((r) => r.name === reward.rankUp!.name)).length ? (
            <Text style={styles.small}>
              New cards in the pool:{' '}
              {cardsUnlockedAt(RANKS.findIndex((r) => r.name === reward.rankUp!.name))
                .map((id) => CARDS[id].name)
                .join(', ')}
            </Text>
          ) : null}
        </View>
      ) : null}
      {state.contract ? (
        <View style={[styles.panel, reward?.contractDone && styles.gold]}>
          <Text style={styles.h2}>
            Contract {reward?.contractDone ? 'complete' : 'failed'}: {CONTRACT[state.contract].name}
          </Text>
          <Text style={styles.small}>
            {CONTRACT[state.contract].text} {reward?.contractDone ? `+${CONTRACT[state.contract].xp} Reputation.` : ''}
          </Text>
        </View>
      ) : null}
      {reward?.wantedUnlocked ? (
        <View style={[styles.panel, styles.gold]}>
          <Text style={styles.h2}>Wanted Level {reward.wantedUnlocked} unlocked</Text>
          <Text style={styles.p}>
            {WANTED_LEVELS[reward.wantedUnlocked].name}: {WANTED_LEVELS[reward.wantedUnlocked].text}
          </Text>
        </View>
      ) : null}
      {reward?.newAchievements.length ? (
        <View style={[styles.panel, styles.gold]}>
          <Text style={styles.h2}>Achievements unlocked</Text>
          {reward.newAchievements.map((a) => (
            <Text key={a.id} style={styles.p}>
              ★ <Text style={styles.b}>{a.name}</Text>: {a.text}
            </Text>
          ))}
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.h2}>Reputation earned: +{total}</Text>
        {reward?.xpLines.map((l, i) => (
          <View key={i} style={styles.rowBetween}>
            <Text style={styles.small}>{l.label}</Text>
            <Text style={styles.small}>+{l.xp}</Text>
          </View>
        ))}
        <Text style={[styles.small, { marginTop: 6 }]}>
          Crew: {state.crew ? CREW[state.crew].name : 'none'} · Wanted Level {state.wanted} · Deck {state.deck.length} cards
          {state.gear.length ? ` · Gear: ${state.gear.map((g) => GEAR[g].name).join(', ')}` : ''}
        </Text>
      </View>

      <Button label="Fly again" onPress={onFlyAgain} />
      <Button kind="secondary" label="Title screen" onPress={() => dispatch({ type: 'TO_TITLE' })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 12, alignItems: 'stretch', width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 40 },
  hero: { borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: colors.panelEdge },
  heroGold: { borderColor: colors.brass, borderWidth: 4 },
  title: { color: colors.brass, fontSize: 40, fontWeight: '900', textAlign: 'center', fontFamily: serif, letterSpacing: 4 },
  title2: { color: colors.brass, fontSize: 28, fontWeight: '900', textAlign: 'center', fontFamily: serif },
  tagline: { color: colors.textDim, textAlign: 'center', fontStyle: 'italic', fontFamily: serif },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: colors.panelEdge },
  gold: { borderColor: colors.brass, borderWidth: 2 },
  h2: { color: colors.text, fontSize: 16, fontWeight: '800', fontFamily: serif },
  p: { color: colors.text, fontSize: 14, lineHeight: 20 },
  story: { color: colors.text, fontSize: 15, lineHeight: 23, fontFamily: serif },
  small: { color: colors.textDim, fontSize: 12, lineHeight: 16 },
  dim: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  b: { fontWeight: '900', color: colors.text },
  b2: { fontWeight: '800', color: colors.text, fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  crewTile: { backgroundColor: colors.panel, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: colors.panelEdge },
  crewSelected: { borderColor: colors.brass, borderWidth: 3 },
  crewBody: { padding: 8, gap: 3 },
  crewName: { color: colors.text, fontWeight: '800', fontFamily: serif, fontSize: 14 },
  crewRole: { color: colors.brass, fontWeight: '800', fontSize: 10, letterSpacing: 1 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.rust,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.brass, borderColor: colors.brass },
  chipText: { color: colors.text, fontWeight: '900', fontSize: 15 },
  modalBg: { flex: 1, backgroundColor: '#000000aa', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.bg,
    maxHeight: '85%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.panelEdge,
  },
  ach: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 10, borderRadius: 10, backgroundColor: colors.panel, opacity: 0.6 },
  achGot: { opacity: 1, borderWidth: 1, borderColor: colors.brass },
  achMark: { fontSize: 22, color: colors.textDim },
});
