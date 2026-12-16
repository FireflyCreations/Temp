import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { newProfile, type Profile } from '../game/progress';

const KEY = 'rimrunners.profile.v1';

/** Loads the saved profile once, and saves every change back to the device. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>(newProfile);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setProfile({ ...newProfile(), ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const save = useCallback((p: Profile) => {
    setProfile(p);
    AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
  }, []);

  return { profile, save, loaded };
}
