import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The store keeps timers and a "swallow clicks until" time in module state, and each test's fake
// clock starts from zero again, so every test gets a fresh copy of the module.
let store: typeof import("./controlBarStore");
let holdControlBar: typeof store.holdControlBar;
let onRevealingPointerDown: typeof store.onRevealingPointerDown;
let setControlBarHovering: typeof store.setControlBarHovering;
let shouldSwallowClick: typeof store.shouldSwallowClick;
let showControlBar: typeof store.showControlBar;

const visible = () => store.useControlBarStore.getState().visible;
const pointerDown = (pointerType: string) => ({ pointerType }) as PointerEvent;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  store = await import("./controlBarStore");
  ({ holdControlBar, onRevealingPointerDown, setControlBarHovering, shouldSwallowClick, showControlBar } = store);
  store.useControlBarStore.setState({ visible: false });
});

afterEach(() => {
  // Let any pending hide timer fire so it can't leak into the next test.
  vi.runOnlyPendingTimers();
});

describe("control bar visibility", () => {
  it("shows, then hides after 3 s", () => {
    showControlBar();
    expect(visible()).toBe(true);
    vi.advanceTimersByTime(2999);
    expect(visible()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(visible()).toBe(false);
  });

  it("restarts the countdown on each show", () => {
    showControlBar();
    vi.advanceTimersByTime(2000);
    showControlBar();
    vi.advanceTimersByTime(2000);
    expect(visible()).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(visible()).toBe(false);
  });

  it("stays up while the pointer is over it, and counts down once it leaves", () => {
    showControlBar();
    setControlBarHovering(true);
    vi.advanceTimersByTime(10_000);
    expect(visible()).toBe(true);

    setControlBarHovering(false);
    vi.advanceTimersByTime(3000);
    expect(visible()).toBe(false);
  });

  it("stays up while held, until every hold is released", () => {
    const releaseMenu = holdControlBar();
    const releaseHint = holdControlBar();
    expect(visible()).toBe(true);
    vi.advanceTimersByTime(10_000);
    expect(visible()).toBe(true);

    releaseMenu();
    vi.advanceTimersByTime(3000);
    expect(visible()).toBe(true);

    releaseHint();
    vi.advanceTimersByTime(3000);
    expect(visible()).toBe(false);
  });

  it("never lets the hold count go negative", () => {
    const release = holdControlBar();
    release();
    release();
    expect(store.useControlBarStore.getState().holds).toBe(0);
  });
});

describe("tap to reveal", () => {
  it("swallows the click of a touch that reveals the hidden bar", () => {
    onRevealingPointerDown(pointerDown("touch"));
    expect(visible()).toBe(true);
    expect(shouldSwallowClick()).toBe(true);
    vi.advanceTimersByTime(500);
    expect(shouldSwallowClick()).toBe(false);
  });

  it("doesn't swallow a touch on a bar that's already showing", () => {
    showControlBar();
    onRevealingPointerDown(pointerDown("touch"));
    expect(shouldSwallowClick()).toBe(false);
  });

  it("never swallows mouse clicks", () => {
    onRevealingPointerDown(pointerDown("mouse"));
    expect(visible()).toBe(true);
    expect(shouldSwallowClick()).toBe(false);
  });
});
