import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { usePlayer } from "./usePlayer";
import { detectContentBox, fitTransform } from "./letterbox";
import useHotkeys from "@/hooks/useHotkeys";

type View = { x: number; y: number; tx: number; ty: number };

const RESET: View = { x: 1, y: 1, tx: 0, ty: 0 };

/**
 * Numpad-style zoom/stretch of the video. Hold Alt for half-size steps.
 * Negative scales are allowed on purpose: zooming out past zero flips the video.
 * 3 auto-fits: it finds the picture inside any black bars and zooms it to fill the screen.
 */
const Zoom = () => {
  const { videoRef } = usePlayer();
  const [view, setView] = useState<View>(RESET);
  const detecting = useRef(false);

  const apply = (next: View) => {
    if (Math.abs(next.x) > 3 || Math.abs(next.y) > 3) {
      console.warn("Zoom limit reached");
      return;
    }

    setView(next);
    // The <video> element outlives player resets, so the zoom carries over to the next stream.
    if (videoRef.current) {
      videoRef.current.style.transform = `translate(${next.tx}px, ${next.ty}px) scale(${next.x}, ${next.y})`;
    }
  };

  const updateZoom = (x: number, y: number) => apply({ ...view, x, y });

  const autoFit = async () => {
    const video = videoRef.current;
    if (!video || detecting.current) return;

    detecting.current = true;
    try {
      const box = await detectContentBox(video);
      if (!box) {
        toast.warn("Couldn't detect the picture edges");
        return;
      }
      const fit = fitTransform(box, video.videoWidth, video.videoHeight, video.clientWidth, video.clientHeight);
      apply({ x: fit.scale, y: fit.scale, tx: fit.tx, ty: fit.ty });
      toast.info(`Auto fit: ${fit.ratio.toFixed(2)}:1`, { autoClose: 2000 });
    } catch (e) {
      console.error("Auto fit failed", e);
      toast.error("Auto fit failed");
    } finally {
      detecting.current = false;
    }
  };

  const step = (e: KeyboardEvent) => (e.altKey ? 0.025 / 2 : 0.025);
  const { x, y } = view;

  useHotkeys({
    "1": (e) => updateZoom(x - step(e), y - step(e)), // zoom out
    "2": (e) => updateZoom(x, y - step(e)), // shrink height
    "3": () => void autoFit(), // fit the picture inside any black bars to the screen
    "4": (e) => updateZoom(x - step(e), y), // shrink width
    "5": () => apply(RESET), // reset
    "6": (e) => updateZoom(x + step(e), y), // stretch width
    "7": () => updateZoom(1.3, 1.3), // 21:9 zoom
    "8": (e) => updateZoom(x, y + step(e)), // stretch height
    "9": (e) => updateZoom(x + step(e), y + step(e)), // zoom in
  });

  return null;
};

export default Zoom;
