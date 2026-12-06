import { create } from "zustand";
import { formatVersion } from "@/config/version";
import { describeBrowser } from "./browser";

type AnalyticsStore = AnalyticsData & {
  updateAnalyticsStore: <K extends keyof AnalyticsData>(key: K, value: AnalyticsData[K]) => void;
};

export const useAnalyticsStore = create<AnalyticsStore>((set) => ({
  user: "",
  volume: -1,
  amplitude: 1,
  source: 3,
  strategy: "dash",
  time: -1,
  subtitleTrack: " ",
  audioTrack: 0,
  fullscreen: false,
  syncing: false,
  paused: false,
  buffered: -1,
  loadTime: -1,
  desync: -1,
  latency: -1,
  timeDesync: -1,
  bandwidth: -1,
  totalBytes: 0,
  version: formatVersion(),
  muted: false,
  autoMuted: false,
  hidden: typeof document !== "undefined" && document.visibilityState === "hidden",
  stalls: 0,
  droppedFrames: -1,
  browser: typeof navigator !== "undefined" ? describeBrowser(navigator.userAgent) : "",
  updateAnalyticsStore: (key, value) => set(() => ({ [key]: value })),
}));

/**
 * Set analytics values without subscribing to the store. Components that only write analytics
 * should use this: reading the whole store re-renders on every playback tick.
 */
export const setAnalytics = (values: Partial<AnalyticsData>) => useAnalyticsStore.setState(values);

/** The analytics values alone, without the store's functions: what is sent to the server. */
export const getAnalyticsData = (): AnalyticsData => {
  // oxlint-disable-next-line no-unused-vars -- only here to leave the function out of `data`
  const { updateAnalyticsStore, ...data } = useAnalyticsStore.getState();
  return data;
};

export default useAnalyticsStore;
