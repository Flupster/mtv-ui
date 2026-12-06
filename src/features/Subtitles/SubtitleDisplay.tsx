import { useEffect, useRef, useState } from "react";
import { usePlayer } from "@/features/Player/usePlayer";
import useSubtitleStore from "./subtitleStore";
import usePlayerStore from "@/features/Player/playerStore";
import { useControlBarVisible } from "@/features/ControlBar/controlBarStore";
import useHotkeys from "@/hooks/useHotkeys";

const SubtitleDisplay = () => {
  const { player } = usePlayer();
  const subtitles = useSubtitleStore((s) => s.subtitles);
  // The active cues, tagged with the track they came from so switching tracks clears them.
  const [active, setActive] = useState<{ src: string; cues: VTTCue[] }>({ src: "", cues: [] });
  const textRef = useRef<HTMLDivElement>(null);
  const subtitleSize = usePlayerStore((s) => s.subtitleSize);
  const subtitlePosition = usePlayerStore((s) => s.subtitlePosition);
  const updatePlayerStore = usePlayerStore((s) => s.updatePlayerStore);
  const showControlBar = useControlBarVisible();
  const enabledSrc = subtitles.find((s) => s.enabled)?.src ?? null;
  const cues = active.src === enabledSrc ? active.cues : [];

  // Lift low subtitles clear of the control bar while it's showing.
  const bottom = subtitlePosition + (showControlBar && subtitlePosition <= 28 ? 40 : 0);

  // Draw the cues of the selected track ourselves (the track is "hidden", so the browser doesn't).
  useEffect(() => {
    if (!enabledSrc || !player.isReady()) return;

    // SubtitleSelector gives each <track> the subtitle's src as its id.
    const track = Array.from(player.getVideoElement().textTracks).find((t) => t.id === enabledSrc);
    if (!track) return;

    const onCueChange = () => {
      setActive({ src: enabledSrc, cues: Array.from(track.activeCues ?? []) as VTTCue[] });
    };

    track.addEventListener("cuechange", onCueChange);
    return () => track.removeEventListener("cuechange", onCueChange);
  }, [enabledSrc, player]);

  /*
   * Show the cues as the browser parses them (getCueAsHTML), never as raw HTML: subtitle text comes from
   * media files and uploads, so it must not be able to add elements or run scripts. Only the WebVTT
   * formatting tags (<b>, <i>, <u>, <c>, <v>, <ruby>, <lang>) become elements.
   */
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const lines = cues.flatMap((cue, i) =>
      i ? [document.createElement("br"), cue.getCueAsHTML()] : [cue.getCueAsHTML()],
    );
    el.replaceChildren(...lines);
  }, [cues]);

  useHotkeys({
    "+": () => updatePlayerStore("subtitleSize", usePlayerStore.getState().subtitleSize + 2),
    "-": () => updatePlayerStore("subtitleSize", usePlayerStore.getState().subtitleSize - 2),
    ArrowUp: () => updatePlayerStore("subtitlePosition", usePlayerStore.getState().subtitlePosition + 2),
    ArrowDown: () => updatePlayerStore("subtitlePosition", usePlayerStore.getState().subtitlePosition - 2),
  });

  return (
    <div
      className="absolute left-0 right-0 flex justify-center select-none pointer-events-none transition-all duration-700"
      style={{
        bottom: `${bottom}px`,
      }}
    >
      <div
        ref={textRef}
        className="text-center px-4 py-2 w-full max-w-[60%] font-semibold text-white whitespace-pre-line
                      [text-shadow:_0_1px_3px_rgba(0,0,0,0.8),_0_2px_8px_rgba(0,0,0,0.6)]"
        style={{ fontSize: `${subtitleSize}px` }}
      />
    </div>
  );
};

export default SubtitleDisplay;
