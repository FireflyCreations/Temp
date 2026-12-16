import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { initialState, reduce } from './src/game/engine';
import { finishRun, lockedCards, type RunReward } from './src/game/progress';
import { CombatScreen } from './src/ui/CombatScreen';
import { EndScreen, TitleScreen } from './src/ui/Meta';
import { RestScreen, RewardScreen } from './src/ui/Screens';
import { MapScreen, ShopScreen } from './src/ui/Run';
import { BriefingScreen, EventScreen } from './src/ui/Story';
import { colors } from './src/ui/theme';
import { useProfile } from './src/ui/useProfile';

export default function App() {
  const [state, dispatch] = useReducer(reduce, undefined, initialState);
  const { profile, save, loaded } = useProfile();
  const [reward, setReward] = useState<RunReward | null>(null);
  const scored = useRef<number | null>(null);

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
    setReward(r);
    save(r.profile);
  }, [state, profile, save]);

  const props = { state, dispatch };
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        {state.phase === 'title' && loaded && <TitleScreen profile={profile} dispatch={dispatch} />}
        {state.phase === 'briefing' && <BriefingScreen {...props} />}
        {state.phase === 'event' && <EventScreen key={`${state.seed}-${state.floor}-${state.event?.id}`} {...props} />}
        {state.phase === 'map' && <MapScreen {...props} />}
        {state.phase === 'shop' && <ShopScreen {...props} />}
        {state.phase === 'combat' && <CombatScreen {...props} />}
        {state.phase === 'reward' && <RewardScreen {...props} />}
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
