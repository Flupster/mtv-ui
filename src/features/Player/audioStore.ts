import { create } from "zustand";
import { logger } from "@/lib/log";

const log = logger("audio");

type AudioStore = {
  /** We muted the video because the browser won't autoplay with sound; waiting for a click or keypress. */
  autoMuted: boolean;
};

export const useAudioStore = create<AudioStore>()(() => ({ autoMuted: false }));

// Bubble-phase click (not pointerdown), so a click on the volume button is handled by the button first.
const GESTURES = ["click", "keydown"] as const;

let mutedVideo: HTMLVideoElement | null = null;

const stopWaiting = () => {
  GESTURES.forEach((g) => window.removeEventListener(g, onGesture));
  mutedVideo?.removeEventListener("volumechange", onVolumeChange);
  mutedVideo = null;
  useAudioStore.setState({ autoMuted: false });
};

/** First click or keypress anywhere: the browser now allows sound, so undo our mute. */
function onGesture() {
  if (mutedVideo?.muted) {
    mutedVideo.muted = false;
    log.info("First click or keypress, unmuting");
  }
  stopWaiting();
}

/** Unmuted some other way first (e.g. the volume button): nothing left to do. */
function onVolumeChange() {
  if (mutedVideo && !mutedVideo.muted) stopWaiting();
}

/** Mute the video until the user's first click or keypress, then unmute it. */
export const autoMute = (video: HTMLVideoElement) => {
  if (useAudioStore.getState().autoMuted) return;
  mutedVideo = video;
  video.muted = true;
  useAudioStore.setState({ autoMuted: true });
  GESTURES.forEach((g) => window.addEventListener(g, onGesture));
  video.addEventListener("volumechange", onVolumeChange);
};

type AutoplayPolicy = "allowed" | "allowed-muted" | "disallowed";
type NavigatorWithAutoplay = Navigator & { getAutoplayPolicy?: (type: "mediaelement") => AutoplayPolicy };

/**
 * Will the browser refuse to autoplay with sound? Browsers that can say (getAutoplayPolicy) are asked;
 * otherwise assume yes until the page has had a click or keypress, which is what every browser requires
 * unless it has its own reason to trust the site.
 */
export const soundAutoplayBlocked = () => {
  const policy = (navigator as NavigatorWithAutoplay).getAutoplayPolicy?.("mediaelement");
  if (policy) return policy !== "allowed";
  return !(navigator.userActivation?.hasBeenActive ?? false);
};
