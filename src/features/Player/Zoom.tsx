import { useRef, useState } from "react";
import { toast, type Id } from "react-toastify";
import { usePlayer } from "./usePlayer";
import { detectContentBox, fitTransform } from "./letterbox";
import useHotkeys from "@/hooks/useHotkeys";
import { logger } from "@/lib/log";

const log = logger("zoom");

type View = { x: number; y: number; tx: number; ty: number };

const RESET: View = { x: 1, y: 1, tx: 0, ty: 0 };

/**
 * Numpad-style zoom/stretch of the video. Hold Alt for half-size steps.
 * Negative scales are allowed on purpose: zooming out past zero flips the video.
 * 7 auto-fits: it finds the picture inside any black bars and zooms it to fill the screen.
 */
const Zoom = () => {
  const { videoRef } = usePlayer();
  const [view, setView] = useState<View>(RESET);
  // Bumped by every zoom change, so a newer key press cancels an auto fit that's still refining.
  const run = useRef(0);

  const show = (next: View) => {
    if (Math.abs(next.x) > 3 || Math.abs(next.y) > 3) {
      log.warn("Zoom limit reached", { x: next.x, y: next.y });
      return;
    }

    setView(next);
    // The <video> element outlives player resets, so the zoom carries over to the next stream.
    if (videoRef.current) {
      videoRef.current.style.transform = `translate(${next.tx}px, ${next.ty}px) scale(${next.x}, ${next.y})`;
    }
  };

  const apply = (next: View) => {
    run.current++;
    show(next);
  };

  const updateZoom = (x: number, y: number) => apply({ ...view, x, y });

  /**
   * Fits from the first frame straight away, then keeps sampling for a few seconds. Later frames can only
   * reveal more picture, so any correction eases the zoom back out.
   */
  const autoFit = async () => {
    const video = videoRef.current;
    if (!video) return;

    const current = ++run.current;
    const stale = () => run.current !== current;
    let toastId: Id | undefined;

    try {
      const box = await detectContentBox(
        video,
        (box) => {
          const fit = fitTransform(box, video.videoWidth, video.videoHeight, video.clientWidth, video.clientHeight);
          show({ x: fit.scale, y: fit.scale, tx: fit.tx, ty: fit.ty });
          const message = `Auto fit: ${fit.ratio.toFixed(2)}:1`;
          if (toastId === undefined) toastId = toast.info(message, { autoClose: 3000 });
          else toast.update(toastId, { render: message });
        },
        stale,
      );
      if (!box && !stale()) toast.warn("Couldn't detect the picture edges");
    } catch (e) {
      log.error("Auto fit failed", e);
      toast.error("Auto fit failed");
    }
  };

  const step = (e: KeyboardEvent) => (e.altKey ? 0.025 / 2 : 0.025);
  const { x, y } = view;

  useHotkeys({
    "1": (e) => updateZoom(x - step(e), y - step(e)), // zoom out
    "2": (e) => updateZoom(x, y - step(e)), // shrink height
    "3": () => updateZoom(1.3, 1.3), // 21:9 zoom
    "4": (e) => updateZoom(x - step(e), y), // shrink width
    "5": () => apply(RESET), // reset
    "6": (e) => updateZoom(x + step(e), y), // stretch width
    "7": () => void autoFit(), // fit the picture inside any black bars to the screen
    "8": (e) => updateZoom(x, y + step(e)), // stretch height
    "9": (e) => updateZoom(x + step(e), y + step(e)), // zoom in
  });

  return null;
};

export default Zoom;
