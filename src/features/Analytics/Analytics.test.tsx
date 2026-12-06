import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakePlayer, renderWithPlayer } from "@/test/player";
import { useAnalyticsStore } from "./analyticsStore";
import Analytics from "./Analytics";

vi.mock("@/lib/socket", async () => (await import("@/test/mockSocket")).socketModule());

/** Renders Analytics with a fake player and returns a way to fire its dash.js events. */
const setup = () => {
  const handlers = new Map<string, (e?: unknown) => void>();
  const player = createFakePlayer({
    on: vi.fn((event: string, fn: (e?: unknown) => void) => handlers.set(event, fn)),
  });
  renderWithPlayer(<Analytics />, { player });
  const fire = (event: string, e?: unknown) => act(() => handlers.get(event)?.(e));
  const stall = () => fire("bufferStalled", { mediaType: "video" });
  return { fire, stall };
};

const stalls = () => useAnalyticsStore.getState().stalls;

beforeEach(() => {
  vi.useFakeTimers();
  useAnalyticsStore.setState({ stalls: 0 });
});
afterEach(() => vi.useRealTimers());

describe("Analytics stall counting", () => {
  it("ignores the stall while the buffer first fills after page load", () => {
    const { stall } = setup();
    stall();
    expect(stalls()).toBe(0);
  });

  it("counts stalls once the grace period is over", () => {
    const { stall } = setup();
    vi.advanceTimersByTime(11_000);
    stall();
    stall();
    expect(stalls()).toBe(2);
  });

  it("starts a new grace period when the stream restarts", () => {
    const { fire, stall } = setup();
    vi.advanceTimersByTime(11_000);
    fire("streamInitialized");
    stall();
    expect(stalls()).toBe(0);
    vi.advanceTimersByTime(11_000);
    stall();
    expect(stalls()).toBe(1);
  });

  it("ignores audio stalls", () => {
    const { fire } = setup();
    vi.advanceTimersByTime(11_000);
    fire("bufferStalled", { mediaType: "audio" });
    expect(stalls()).toBe(0);
  });
});
