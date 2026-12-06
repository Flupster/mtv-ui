import { useEffect } from "react";
import { socket } from "@/lib/socket";
import { getAnalyticsData, setAnalytics, useAnalyticsStore } from "./analyticsStore";
import { usePlayer } from "@/features/Player/usePlayer";
import { FragmentLoadingCompletedEvent, FragmentRequest } from "dashjs";

/** How often our analytics are reported to the server, at most. */
const REPORT_EVERY_MS = 1000;

/** Collects playback stats into the analytics store and reports them to the server. Renders nothing. */
const Analytics = () => {
  const { player } = usePlayer();

  useEffect(() => {
    const onPlaybackTimeUpdated = () => {
      if (!player.isReady()) return;
      setAnalytics({
        buffered: player.getBufferLength("video"),
        time: player.time(),
        paused: player.isPaused(),
        volume: player.getVolume(),
      });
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
    return () => {
      player.off("playbackTimeUpdated", onPlaybackTimeUpdated);
      player.off("fragmentLoadingCompleted", onFragmentLoadingCompleted);
    };
  }, [player]);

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
