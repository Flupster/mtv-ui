import { MediaPlayer, MediaPlayerClass } from "dashjs";
import { createContext, ReactNode, useRef, useState } from "react";
import { useControlBarVisible } from "@/features/ControlBar/controlBarStore";

// Define the PlayerContext type
type PlayerContextType = {
  player: MediaPlayerClass;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  live: boolean;
  setLive: React.Dispatch<React.SetStateAction<boolean>>;
};

// Create the context with an initial value of null
const PlayerContext = createContext<PlayerContextType | null>(null);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
  // Initialize player when the provider mounts
  const [live, setLive] = useState(false);
  const [player] = useState(() => MediaPlayer().create());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const showControlBar = useControlBarVisible();

  return (
    <PlayerContext.Provider value={{ player, videoRef, live, setLive }}>
      <div className={`w-screen h-screen ${showControlBar ? "cursor-auto" : "cursor-none"}`}>
        <video
          ref={videoRef}
          className="w-full h-full object-contain transition-transform duration-250 ease-in-out"
        ></video>
      </div>

      {children}
    </PlayerContext.Provider>
  );
};

export default PlayerContext;
