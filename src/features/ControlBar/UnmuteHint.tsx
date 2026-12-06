import { useEffect, useState } from "react";
import { useAudioStore } from "@/features/Player/audioStore";
import { PANEL } from "@/components/ui/styles";

const SHOW_FOR_MS = 3000;
const FADE_MS = 500;

/**
 * Shown at the bottom centre for a few seconds when the browser forced us to start muted.
 * It only informs: any click or keypress unmutes (see Syncer), even after the hint has faded.
 */
const UnmuteHint = () => {
  const autoMuted = useAudioStore((s) => s.autoMuted);
  const [phase, setPhase] = useState<"shown" | "fading" | "gone">("gone");

  // A new auto-mute starts a fresh show → fade → gone cycle.
  // Phase changes happen in timer callbacks, never synchronously in the effect.
  useEffect(() => {
    if (!autoMuted) return;
    const timers = [
      setTimeout(() => setPhase("shown"), 0),
      setTimeout(() => setPhase("fading"), SHOW_FOR_MS),
      setTimeout(() => setPhase("gone"), SHOW_FOR_MS + FADE_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [autoMuted]);

  if (!autoMuted || phase === "gone") return null;

  return (
    <div
      role="status"
      className={`absolute bottom-14 left-1/2 -translate-x-1/2 px-4 py-2.5 whitespace-nowrap pointer-events-none text-sm! font-medium text-white! transition-opacity starting:opacity-0 ${PANEL} ${
        phase === "fading" ? "opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      Click anywhere to unmute audio
    </div>
  );
};

export default UnmuteHint;
