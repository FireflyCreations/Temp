import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { initialState, reduce } from './src/game/engine';
import { finishRun, lockedCards, type Profile, type RunReward } from './src/game/progress';
import { CombatScreen } from './src/ui/CombatScreen';
import { EndScreen, TitleScreen } from './src/ui/Meta';
import { RestScreen, RewardScreen } from './src/ui/Screens';
import { MapScreen, ShopScreen } from './src/ui/Run';
import { BriefingScreen, EventScreen } from './src/ui/Story';
import { colors } from './src/ui/theme';
import { COMBAT_STEPS } from './src/ui/Tutorial';
import { useProfile } from './src/ui/useProfile';

const NEW_TUTORIAL = { map: false, fight: 0 };

export default function App() {
  const [state, dispatch] = useReducer(reduce, undefined, initialState);
  const { profile, save, loaded } = useProfile();
  const [reward, setReward] = useState<RunReward | null>(null);
  const scored = useRef<number | null>(null);

  // First-run tutorial: a map tip, a step-by-step first fight, then a reward tip.
  const [tut, setTut] = useState(NEW_TUTORIAL);
  const tutorialOn = loaded && !profile.tutorialDone;
  const endTutorial = useCallback(() => save({ ...profile, tutorialDone: true }), [profile, save]);

  // When a run ends, score it exactly once and save the profile.
  useEffect(() => {
    const over = state.phase === 'victory' || state.phase === 'defeat';
    if (!over) {
      scored.current = null;
      return;
    }
    if (scored.current === state.seed) return;
    scored.current = state.seed;
    const r = finishRun(profile, state);
    // Anyone who has finished a run has seen enough of the tutorial.
    const p: Profile = { ...r.profile, tutorialDone: true };
    setReward({ ...r, profile: p });
    save(p);
  }, [state, profile, save]);

  const props = { state, dispatch };
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        {state.phase === 'title' && loaded && (
          <TitleScreen
            profile={profile}
            dispatch={dispatch}
            onReplayTutorial={() => {
              setTut(NEW_TUTORIAL);
              save({ ...profile, tutorialDone: false });
            }}
          />
        )}
        {state.phase === 'briefing' && <BriefingScreen {...props} />}
        {state.phase === 'event' && <EventScreen key={`${state.seed}-${state.floor}-${state.event?.id}`} {...props} />}
        {state.phase === 'map' && (
          <MapScreen
            {...props}
            tip={tutorialOn && !tut.map ? { onDone: () => setTut((t) => ({ ...t, map: true })), onSkip: endTutorial } : undefined}
          />
        )}
        {state.phase === 'shop' && <ShopScreen {...props} />}
        {state.phase === 'combat' && (
          <CombatScreen
            {...props}
            coach={
              tutorialOn && tut.fight < COMBAT_STEPS.length
                ? { step: tut.fight, goTo: (n) => setTut((t) => ({ ...t, fight: n })), skip: endTutorial }
                : undefined
            }
          />
        )}
        {state.phase === 'reward' && <RewardScreen {...props} tip={tutorialOn ? { onDone: endTutorial, onSkip: endTutorial } : undefined} />}
        {state.phase === 'rest' && <RestScreen {...props} />}
        {(state.phase === 'victory' || state.phase === 'defeat') && (
          <EndScreen
            state={state}
            reward={reward}
            dispatch={dispatch}
            onFlyAgain={() =>
              dispatch({
                type: 'START_RUN',
                seed: Date.now() % 2147483647,
                crew: state.crew ?? 'nadia',
                job: state.job,
                wanted: Math.min(state.wanted, profile.maxWanted),
                lockedCards: lockedCards(profile),
              })
            }
          />
        )}
        <StatusBar style="light" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
