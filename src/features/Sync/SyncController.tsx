import { useEffect, useRef } from "react";
import useHotkeys from "@/hooks/useHotkeys";
import { autoMute } from "@/features/Player/audioStore";
import { usePlayer } from "@/features/Player/usePlayer";
import { socket } from "@/lib/socket";
import SyncerPlugin from "./syncer";
import { useState } from "react";
import { SpinnerBall, Monitor, SpeakerHigh } from "@phosphor-icons/react";
import useAuthStore from "@/features/Auth/authStore";
import { setAnalytics } from "@/features/Analytics/analyticsStore";
import { type MediaPlayerClass } from "dashjs";
import { logger } from "@/lib/log";

const log = logger("sync");

declare global {
  interface Window {
    player: MediaPlayerClass;
    socket: typeof socket;
    syncer: { desync: number; seekToLive: () => void };
  }
}

const SyncController = () => {
  const { player, initialize, reinitialize, videoRef, setLive } = usePlayer();
  const [desync, setDesync] = useState(0);
  const [vBuffer, setVBuffer] = useState(0);
  const [aBuffer, setABuffer] = useState(0);
  const [show, setShow] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const admin = useAuthStore((s) => s.admin);
  const syncerRef = useRef<SyncerPlugin | null>(null);

  // Admins nudge the shared start time: left = 5 s back, right = 5 s forward.
  const nudgeStartTime = (offset: number) => {
    const syncer = syncerRef.current;
    if (!admin || !syncer) return;
    socket.emit("update-start-time", syncer.starttime + offset);
  };

  useHotkeys({
    d: () => setShow((prev) => !prev),
    ArrowLeft: () => nudgeStartTime(5000),
    ArrowRight: () => nudgeStartTime(-5000),
  });

  // fast desync display
  useEffect(() => {
    if (!syncing) return;

    const interval = setInterval(() => {
      setDesync(window.syncer?.desync as unknown as number);
    }, 1);
    return () => {
      clearInterval(interval);
    };
  }, [syncing]);

  useEffect(() => {
    if (!player) return;
    const syncer = new SyncerPlugin(player, socket);
    syncerRef.current = syncer;
    window.syncer = syncer;

    const onStarted = () => {
      log.debug("Playback started, checking desync");
      checkDesync();
    };

    player.on("playbackStarted", onStarted);

    const checkDesync = () => {
      setDesync(syncer.desync);
      setSyncing(syncer.syncing);
      setAnalytics({
        desync: syncer.desync,
        syncing: syncer.syncing,
        latency: syncer.offset / 1000,
        timeDesync: syncer.timeDesync,
      });

      if (!player.isReady()) {
        log.debug("Player not ready, waiting");
        setLive(false);
        return;
      }

      if (syncer.starttime === -1) {
        log.info("Nothing is live, stopping the player");
        setLive(false);
        player.reset();
        return;
      }

      if (syncer.expectedTime > player.duration() * 1000) {
        log.info("Stream has ended, stopping the player", {
          expected: syncer.expectedTime,
          duration: player.duration() * 1000,
        });
        setLive(false);
        player.reset();
        return;
      }

      if (player.isPaused()) {
        log.debug("Paused, resuming");
        player.play();
      }

      log.debug("Live", { desync: Math.round(syncer.desync) });
      setLive(true);

      if (syncer.absDesync > 5000) {
        log.info("Over 5 s off, jumping to live", { desync: Math.round(syncer.desync) });
        syncer.stopSync();
        return syncer.seekToLive(true);
      }

      if (syncer.syncing) {
        return log.debug("Already catching up");
      }

      if (syncer.absDesync > 1000) {
        log.debug("Over 1 s off");
        return syncer.startSync();
      }

      if (syncer.absDesync > 250) {
        log.debug("Over 250 ms off");
        return syncer.startSync(5000);
      }

      if (syncer.absDesync > 100) {
        log.debug("Over 100 ms off");
        return syncer.startSync(3000);
      }
    };

    const onStartTime = (starttime: number) => {
      log.info("Start time from server", { starttime });

      // start time has not changed, do nothing.
      if (syncer.starttime === starttime) return;
      syncer.starttime = starttime;

      // if start time is -1, pause the player. as nothing is playing.
      if (starttime === -1 && player.isReady()) {
        syncer.stopSync();
        player.reset();
        return;
      }

      if (!player.isReady()) {
        log.debug("Player not started yet, starting it");
        initialize();
      } else {
        syncer.seekToLive(true);
      }
    };

    const intBuffer = setInterval(() => {
      setVBuffer(player.getBufferLength("video"));
      setABuffer(player.getBufferLength("audio"));
    }, 100);

    const checkInterval = setInterval(checkDesync, 1000);
    socket.on("start-time", onStartTime);
    socket.emit("get-start-time", onStartTime);
    socket.emit("ready");
    return () => {
      clearInterval(checkInterval);
      clearInterval(intBuffer);
      socket.off("start-time", onStartTime);
      player.off("playbackStarted", onStarted);
      syncer.destroy();
      if (syncerRef.current === syncer) syncerRef.current = null;
    };
  }, [player]);

  useEffect(() => {
    const start = Date.now();

    initialize();

    window.player = player;
    window.socket = socket;

    const onPlaying = () => {
      const loadTime = Date.now() - start;
      log.info("Video playing", { loadTime: `${loadTime} ms` });
      setAnalytics({ loadTime });
      player.off("playbackPlaying", onPlaying);
    };

    player.on("playbackPlaying", onPlaying);
    return () => {
      player.off("playbackPlaying", onPlaying);
    };
  }, []);

  // Fallback: we usually start muted when sound is likely blocked (usePlayer), but if the browser
  // still refuses play(), mute and retry; the first click or keypress unmutes.
  useEffect(() => {
    const onPlaybackNotAllowed = () => {
      if (!videoRef.current) return;
      log.warn("Browser blocked playback, retrying muted until the first click or keypress");
      autoMute(videoRef.current);
      reinitialize();
    };

    player.on("playbackNotAllowed", onPlaybackNotAllowed);
    return () => {
      player.off("playbackNotAllowed", onPlaybackNotAllowed);
    };
  }, [player]);

  useEffect(() => {
    const onNewStream = () => {
      log.info("New stream starting, attaching in 10 s");
      setTimeout(reinitialize, 10000);
    };

    socket.on("ffmpeg-start", onNewStream);
    return () => {
      socket.off("ffmpeg-start", onNewStream);
    };
  }, [player, socket, reinitialize]);

  if (!(show || syncing)) return null;

  return (
    <>
      <div className="absolute flex flex-col items-end font-mono text-lg w-34 text-whiteish/50 top-0 right-0 text-right z-50 p-2 select-none">
        <div className="flex items-center">
          <div className="pr-1">{desync ? desync.toFixed(3) : "-"}</div>
          <SpinnerBall />
        </div>
        <div className="flex items-center">
          <div className="pr-1 ">{isNaN(vBuffer) ? "-" : vBuffer}</div>
          <Monitor />
        </div>
        <div className="flex items-center">
          <div className="pr-1">{isNaN(aBuffer) ? "-" : aBuffer}</div>
          <SpeakerHigh />
        </div>
      </div>
    </>
  );
};

export default SyncController;
