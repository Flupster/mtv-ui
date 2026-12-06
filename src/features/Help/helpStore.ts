import { create } from "zustand";

type HelpStore = { open: boolean };

/** Whether the keyboard shortcuts popup is open. Opened by "?" or the control bar button. */
export const useHelpStore = create<HelpStore>()(() => ({ open: false }));

export const setHelpOpen = (open: boolean) => useHelpStore.setState({ open });
export const toggleHelp = () => useHelpStore.setState((s) => ({ open: !s.open }));
