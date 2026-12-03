import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants';
import { useDataVersion } from '../context/AppContext';

/**
 * Loads data for a tab with stale-while-revalidate behaviour.
 *  - Fetches when the tab becomes active and whenever the shared data version changes.
 *  - With `cacheKey`, the last result is shown instantly (even after an app restart) while fresh
 *    data loads in the background.
 *  - `loading` is only true while there is nothing to show yet, so refreshes never flash a spinner.
 */
export default function useLoad(loader, active = true, cacheKey = null) {
  const version = useDataVersion();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const hasData = useRef(false);
  const lastVersion = useRef(-1);
  const requestId = useRef(0);

  const storageKey = cacheKey ? `${STORAGE_KEYS.CACHE_PREFIX}${cacheKey}` : null;

  // Show the previously saved result straight away.
  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled || !raw || hasData.current) return;
        hasData.current = true;
        setData(JSON.parse(raw));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const run = useCallback(
    async (pull = false) => {
      const id = ++requestId.current;
      if (pull) setRefreshing(true);
      else if (!hasData.current) setLoading(true);
      try {
        const result = await loaderRef.current();
        if (id !== requestId.current) return; // a newer request superseded this one
        hasData.current = true;
        setData(result);
        setError('');
        if (storageKey) AsyncStorage.setItem(storageKey, JSON.stringify(result)).catch(() => {});
      } catch (err) {
        if (id === requestId.current) setError(err.message);
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [storageKey]
  );

  useEffect(() => {
    if (!active || lastVersion.current === version) return;
    lastVersion.current = version;
    run();
  }, [active, version, run]);

  return { data, setData, error, loading, refreshing, refresh: () => run(true), reload: () => run() };
}
