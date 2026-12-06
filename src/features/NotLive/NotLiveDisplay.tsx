import { useEffect, useState } from "react";
import { usePlayer } from "@/features/Player/usePlayer";
import MovieSuggestor from "@/features/NotLive/Screens/MovieSuggestions/MovieSuggestor";

const FADE_MS = 3000;

/** Movie suggestions while nothing is playing; fades out once the stream goes live. */
const NotLiveDisplay = () => {
  const { live } = usePlayer();
  // Counts live sessions; `fadedSession` records which one has finished fading out.
  const [session, setSession] = useState(0);
  const [wasLive, setWasLive] = useState(live);
  const [fadedSession, setFadedSession] = useState(-1);

  // Going live starts a new session (state adjusted during render, not in an effect).
  if (live !== wasLive) {
    setWasLive(live);
    if (live) setSession((s) => s + 1);
  }

  useEffect(() => {
    if (!live) return;
    const timeout = setTimeout(() => setFadedSession(session), FADE_MS);
    return () => clearTimeout(timeout);
  }, [live, session]);

  if (live && fadedSession === session) return null;

  return (
    <div
      className="absolute top-0 left-0 w-screen h-screen z-40 transition-opacity select-none"
      style={{ opacity: live ? 0 : 1, transitionDuration: `${FADE_MS}ms` }}
    >
      <MovieSuggestor />
    </div>
  );
};

export default NotLiveDisplay;
