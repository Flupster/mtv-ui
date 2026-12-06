import { useEffect } from "react";
import { socket } from "@/lib/socket";
import { getAnalyticsData, setAnalytics, useAnalyticsStore } from "./analyticsStore";
import { usePlayer } from "@/features/Player/usePlayer";
import { useAudioStore } from "@/features/Player/audioStore";
import { BufferEvent, FragmentLoadingCompletedEvent, FragmentRequest } from "dashjs";

/** How often our analytics are reported to the server, at most. */
const REPORT_EVERY_MS = 1000;

/** Stalls are counted over this window, so the number reflects how playback is going now. */
const STALL_WINDOW_MS = 10 * 60 * 1000;

/** Stalls this soon after a stream starts are the buffer filling up for the first time, not a problem. */
const STALL_GRACE_MS = 10 * 1000;

/** The share of frames the browser dropped so far, or -1 before any were decoded. */
const droppedShare = (video: HTMLVideoElement | null) => {
  const quality = video?.getVideoPlaybackQuality?.();
  if (!quality || !quality.totalVideoFrames) return -1;
  return quality.droppedVideoFrames / quality.totalVideoFrames;
};

/** Collects playback stats into the analytics store and reports them to the server. Renders nothing. */
const Analytics = () => {
  const { player, videoRef } = usePlayer();

  useEffect(() => {
    let stallTimes: number[] = [];
    let graceUntil = Date.now() + STALL_GRACE_MS;
    const onStreamInitialized = () => {
      graceUntil = Date.now() + STALL_GRACE_MS;
    };
    const recentStalls = () => {
      const since = Date.now() - STALL_WINDOW_MS;
      stallTimes = stallTimes.filter((t) => t >= since);
      return stallTimes.length;
    };

    const onPlaybackTimeUpdated = () => {
      if (!player.isReady()) return;
      setAnalytics({
        buffered: player.getBufferLength("video"),
        time: player.time(),
        paused: player.isPaused(),
        volume: player.getVolume(),
        muted: videoRef.current?.muted ?? false,
        stalls: recentStalls(),
        droppedFrames: droppedShare(videoRef.current),
      });
    };

    const onBufferStalled = (e: BufferEvent) => {
      if (e.mediaType !== "video" || Date.now() < graceUntil) return;
      stallTimes.push(Date.now());
      setAnalytics({ stalls: recentStalls() });
    };

    const onFragmentLoadingCompleted = (e: FragmentLoadingCompletedEvent) => {
      if (!player.isReady()) return;

      const r = e.request as FragmentRequest & { endDate: Date }; //DASHJS TYPES ARE WRONG
      if (r.mediaType !== "video" || !r.firstByteDate || !r.endDate) return;
      const bandwidth = r.bytesTotal / ((+r.endDate - +r.firstByteDate) / 1000);
      useAnalyticsStore.setState((s) => ({ totalBytes: s.totalBytes + r.bytesTotal, bandwidth }));
    };

    player.on("playbackTimeUpdated", onPlaybackTimeUpdated);
    player.on("fragmentLoadingCompleted", onFragmentLoadingCompleted);
    player.on("bufferStalled", onBufferStalled);
    player.on("streamInitialized", onStreamInitialized);
    return () => {
      player.off("playbackTimeUpdated", onPlaybackTimeUpdated);
      player.off("fragmentLoadingCompleted", onFragmentLoadingCompleted);
      player.off("bufferStalled", onBufferStalled);
      player.off("streamInitialized", onStreamInitialized);
    };
  }, [player, videoRef]);

  // Whether we're waiting for a click to unmute, and whether the tab is in the background.
  useEffect(() => {
    const onVisibility = () => setAnalytics({ hidden: document.visibilityState === "hidden" });
    const syncMuted = ({ autoMuted }: { autoMuted: boolean }) =>
      setAnalytics({ autoMuted, muted: videoRef.current?.muted ?? autoMuted });

    onVisibility();
    syncMuted(useAudioStore.getState());
    document.addEventListener("visibilitychange", onVisibility);
    const unsubscribe = useAudioStore.subscribe(syncMuted);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribe();
    };
  }, [videoRef]);

  // Report changes, throttled: the first change is sent right away, any later ones at most once per interval.
  useEffect(() => {
    let lastSent = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;

    const send = () => {
      pending = undefined;
      lastSent = Date.now();
      socket.emit("analytics-data", getAnalyticsData());
    };

    send();
    const unsubscribe = useAnalyticsStore.subscribe(() => {
      if (pending) return;
      pending = setTimeout(send, Math.max(0, lastSent + REPORT_EVERY_MS - Date.now()));
    });

    return () => {
      unsubscribe();
      clearTimeout(pending);
    };
  }, []);

  return null;
};

export default Analytics;
