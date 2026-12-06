import { use } from "react";
import PlayerContext from "./PlayerContext";
import usePlayerStore from "./playerStore";
import { autoMute, soundAutoplayBlocked } from "./audioStore";
import { interceptor, videoSettings } from "./dash";

export const usePlayer = () => {
  const context = use(PlayerContext);

  if (!context) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }

  const { player, videoRef } = context;

  const initialize = (url?: string) => {
    if (player.isReady()) {
      console.warn("Player is already initialized");
      return;
    }

    if (!videoRef.current) {
      console.error("Video ref is not set");
      return;
    }

    if (!url) {
      const { server, strategy } = usePlayerStore.getState();
      url = `https://${server}/${strategy}/stream.mpd`;
    }

    // Start muted rather than have the browser reject play(); the first click or keypress unmutes.
    if (soundAutoplayBlocked()) autoMute(videoRef.current);

    console.log("Initializing player...");
    player.initialize(videoRef.current, url, true);
    player.addResponseInterceptor(interceptor);
    player.updateSettings(videoSettings);
  };

  const reinitialize = (url?: string) => {
    if (player.isReady()) {
      console.log("Resetting player...");
      player.reset();
    }
    initialize(url);
  };

  return { ...context, reinitialize, initialize };
};
