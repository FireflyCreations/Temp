import { StatusBar } from 'expo-status-bar';
import React, { useReducer } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { initialState, reduce } from './src/game/engine';
import { CombatScreen } from './src/ui/CombatScreen';
import { EndScreen, RestScreen, RewardScreen, TitleScreen } from './src/ui/Screens';
import { colors } from './src/ui/theme';

export default function App() {
  const [state, dispatch] = useReducer(reduce, undefined, initialState);
  const props = { state, dispatch };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        {state.phase === 'title' && <TitleScreen {...props} />}
        {state.phase === 'combat' && <CombatScreen {...props} />}
        {state.phase === 'reward' && <RewardScreen {...props} />}
        {state.phase === 'rest' && <RestScreen {...props} />}
        {(state.phase === 'victory' || state.phase === 'defeat') && <EndScreen {...props} />}
        <StatusBar style="light" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
