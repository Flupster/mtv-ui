import { CornersOut, CornersIn } from "@phosphor-icons/react";
import { usePlayer } from "@/features/Player/usePlayer";
import { useEffect, useState } from "react";
import { setAnalytics } from "@/features/Analytics/analyticsStore";
import BarButton from "./BarButton";

const toggleFullscreen = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

const Fullscreen = () => {
  const { player } = usePlayer();
  const [fullscreen, setFullscreen] = useState(() => !!document.fullscreenElement);

  useEffect(() => {
    const video = player.getVideoElement();
    video.addEventListener("dblclick", toggleFullscreen);
    return () => video.removeEventListener("dblclick", toggleFullscreen);
  }, [player]);

  // Track the real state, whichever way fullscreen was entered or left (button, double-click, Esc).
  useEffect(() => {
    const onFullscreenChange = () => {
      const isFullscreen = !!document.fullscreenElement;
      setFullscreen(isFullscreen);
      setAnalytics({ fullscreen: isFullscreen });
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const label = fullscreen ? "Exit fullscreen" : "Fullscreen";

  return (
    <BarButton aria-label={label} title={label} onClick={toggleFullscreen}>
      {fullscreen ? <CornersIn /> : <CornersOut />}
    </BarButton>
  );
};

export default Fullscreen;
