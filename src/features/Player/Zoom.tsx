import { useState } from "react";
import { usePlayer } from "./usePlayer";
import useHotkeys from "@/hooks/useHotkeys";

/**
 * Numpad-style zoom/stretch of the video. Hold Alt for half-size steps.
 * Negative scales are allowed on purpose: zooming out past zero flips the video.
 */
const Zoom = () => {
  const { videoRef } = usePlayer();
  const [zoom, setZoom] = useState<[number, number]>([1, 1]);

  const updateZoom = (x: number, y: number) => {
    if (Math.abs(x) > 3 || Math.abs(y) > 3) {
      console.warn("Zoom limit reached");
      return;
    }

    setZoom([x, y]);
    // The <video> element outlives player resets, so the zoom carries over to the next stream.
    if (videoRef.current) videoRef.current.style.transform = `scale(${x}, ${y})`;
  };

  const step = (e: KeyboardEvent) => (e.altKey ? 0.025 / 2 : 0.025);
  const [x, y] = zoom;

  useHotkeys({
    "1": (e) => updateZoom(x - step(e), y - step(e)), // zoom out
    "2": (e) => updateZoom(x, y - step(e)), // shrink height
    "4": (e) => updateZoom(x - step(e), y), // shrink width
    "5": () => updateZoom(1, 1), // reset
    "6": (e) => updateZoom(x + step(e), y), // stretch width
    "7": () => updateZoom(1.3, 1.3), // 21:9 zoom
    "8": (e) => updateZoom(x, y + step(e)), // stretch height
    "9": (e) => updateZoom(x + step(e), y + step(e)), // zoom in
  });

  return null;
};

export default Zoom;
