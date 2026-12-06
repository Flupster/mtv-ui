import { afterEach, describe, expect, it, vi } from "vitest";
import { autoMute, soundAutoplayBlocked, useAudioStore } from "./audioStore";

const autoMuted = () => useAudioStore.getState().autoMuted;

afterEach(() => {
  // Finish any wait left over by a test, so the next one starts clean.
  window.dispatchEvent(new Event("click"));
  vi.unstubAllGlobals();
});

describe("autoMute", () => {
  it("mutes the video and waits for a gesture", () => {
    const video = document.createElement("video");
    autoMute(video);
    expect(video.muted).toBe(true);
    expect(autoMuted()).toBe(true);
  });

  it.each(["click", "keydown"])("unmutes on the first %s anywhere", (gesture) => {
    const video = document.createElement("video");
    autoMute(video);
    window.dispatchEvent(new Event(gesture));
    expect(video.muted).toBe(false);
    expect(autoMuted()).toBe(false);
  });

  it("stops waiting if the viewer unmutes some other way first", () => {
    const video = document.createElement("video");
    autoMute(video);
    video.muted = false;
    video.dispatchEvent(new Event("volumechange"));
    expect(autoMuted()).toBe(false);

    // A later click doesn't touch the video any more, e.g. if it was muted on purpose since.
    video.muted = true;
    window.dispatchEvent(new Event("click"));
    expect(video.muted).toBe(true);
  });

  it("ignores a second call while already waiting", () => {
    const first = document.createElement("video");
    const second = document.createElement("video");
    autoMute(first);
    autoMute(second);
    expect(second.muted).toBe(false);
    window.dispatchEvent(new Event("click"));
    expect(first.muted).toBe(false);
  });
});

describe("soundAutoplayBlocked", () => {
  const stubNavigator = (props: object) => vi.stubGlobal("navigator", { ...props });

  it("asks the browser when it can say", () => {
    stubNavigator({ getAutoplayPolicy: () => "allowed" });
    expect(soundAutoplayBlocked()).toBe(false);
    stubNavigator({ getAutoplayPolicy: () => "allowed-muted" });
    expect(soundAutoplayBlocked()).toBe(true);
    stubNavigator({ getAutoplayPolicy: () => "disallowed" });
    expect(soundAutoplayBlocked()).toBe(true);
  });

  it("otherwise assumes blocked until the page has had a click or keypress", () => {
    stubNavigator({ userActivation: { hasBeenActive: false } });
    expect(soundAutoplayBlocked()).toBe(true);
    stubNavigator({ userActivation: { hasBeenActive: true } });
    expect(soundAutoplayBlocked()).toBe(false);
  });

  it("assumes blocked when the browser gives no hints at all", () => {
    stubNavigator({});
    expect(soundAutoplayBlocked()).toBe(true);
  });
});
