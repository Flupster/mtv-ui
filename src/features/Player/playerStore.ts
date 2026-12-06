import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Strategy = "dash" | "remux";

type PlayerSettings = {
  server: string;
  strategy: Strategy;
  volume: number;
  subtitleSize: number;
  subtitlePosition: number;
  /** Show the "?" shortcuts button in the control bar. Saved, like everything in this store. */
  showHelpButton: boolean;
};

type PlayerStore = PlayerSettings & {
  updatePlayerStore: <K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) => void;
};

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set) => ({
      server: "minusten.tv",
      strategy: "dash",
      volume: 50,
      subtitleSize: 38,
      subtitlePosition: 40,
      showHelpButton: true,
      updatePlayerStore: (key, value) => set(() => ({ [key]: value })),
    }),
    { name: "player-store" },
  ),
);

export default usePlayerStore;
