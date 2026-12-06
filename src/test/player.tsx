import { render } from "@testing-library/react";
import type { MediaPlayerClass } from "dashjs";
import type { ReactNode } from "react";
import { vi } from "vitest";
import PlayerContext from "@/features/Player/PlayerContext";

/** A fake dash.js player: only what the code under test calls. Override any method per test. */
export const createFakePlayer = (overrides: Partial<Record<string, unknown>> = {}) =>
  ({
    isReady: vi.fn(() => true),
    getVideoElement: vi.fn(() => document.createElement("video")),
    on: vi.fn(),
    off: vi.fn(),
    time: vi.fn(() => 0),
    seek: vi.fn(),
    setPlaybackRate: vi.fn(),
    ...overrides,
  }) as unknown as MediaPlayerClass;

/** Render inside a PlayerContext, as the app's PlayerProvider would, without creating a real player. */
export const renderWithPlayer = (
  ui: ReactNode,
  { player = createFakePlayer(), live = false }: { player?: MediaPlayerClass; live?: boolean } = {},
) => {
  const value = (isLive: boolean) => ({
    player,
    videoRef: { current: null },
    live: isLive,
    setLive: vi.fn(),
  });
  const result = render(<PlayerContext.Provider value={value(live)}>{ui}</PlayerContext.Provider>);
  return {
    ...result,
    player,
    setLive: (isLive: boolean) =>
      result.rerender(<PlayerContext.Provider value={value(isLive)}>{ui}</PlayerContext.Provider>),
  };
};
