import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

/**
 * Shared UI state is split into three contexts so a change only re-renders what needs it:
 *  - actions: stable callbacks (never change, so using them never causes a re-render)
 *  - data version: bumps when data changes so screens know to refetch
 *  - UI state: current tab, add/edit sheet, profile modal
 */
const ActionsContext = createContext(null);
const VersionContext = createContext(0);
const UiContext = createContext(null);

export function AppProvider({ children }) {
  const [version, setVersion] = useState(0);
  const [sheet, setSheet] = useState({ open: false, mode: 'smart', editing: null });
  const [profileOpen, setProfileOpen] = useState(false);
  const [tab, setTab] = useState('home');

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const openAdd = useCallback((mode = 'smart') => setSheet({ open: true, mode, editing: null }), []);
  const openEdit = useCallback((expense) => setSheet({ open: true, mode: 'manual', editing: expense }), []);
  const closeSheet = useCallback(() => setSheet((s) => ({ ...s, open: false })), []);

  const actions = useMemo(
    () => ({ bump, openAdd, openEdit, closeSheet, setTab, setProfileOpen }),
    [bump, openAdd, openEdit, closeSheet]
  );
  const ui = useMemo(() => ({ tab, sheet, profileOpen }), [tab, sheet, profileOpen]);

  return (
    <ActionsContext.Provider value={actions}>
      <VersionContext.Provider value={version}>
        <UiContext.Provider value={ui}>{children}</UiContext.Provider>
      </VersionContext.Provider>
    </ActionsContext.Provider>
  );
}

export const useAppActions = () => useContext(ActionsContext);
export const useDataVersion = () => useContext(VersionContext);
export const useAppUi = () => useContext(UiContext);

/** Everything at once. Prefer the narrower hooks above in screens. */
export function useApp() {
  return { ...useAppActions(), ...useAppUi(), version: useDataVersion() };
}
