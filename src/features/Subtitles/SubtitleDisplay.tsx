import { useEffect, useState } from "react";
import { usePlayer } from "@/features/Player/usePlayer";
import useSubtitleStore from "./subtitleStore";
import usePlayerStore from "@/features/Player/playerStore";
import { useControlBarVisible } from "@/features/ControlBar/controlBarStore";
import useHotkeys from "@/hooks/useHotkeys";

const SubtitleDisplay = () => {
  const { player } = usePlayer();
  const subtitles = useSubtitleStore((s) => s.subtitles);
  // The current cue text, tagged with the track it came from so switching tracks clears it.
  const [cue, setCue] = useState({ src: "", text: "" });
  const subtitleSize = usePlayerStore((s) => s.subtitleSize);
  const subtitlePosition = usePlayerStore((s) => s.subtitlePosition);
  const updatePlayerStore = usePlayerStore((s) => s.updatePlayerStore);
  const showControlBar = useControlBarVisible();
  const enabledSrc = subtitles.find((s) => s.enabled)?.src ?? null;
  const subText = cue.src === enabledSrc ? cue.text : "";

  // Lift low subtitles clear of the control bar while it's showing.
  const bottom = subtitlePosition + (showControlBar && subtitlePosition <= 28 ? 40 : 0);

  // Draw the cues of the selected track ourselves (the track is "hidden", so the browser doesn't).
  useEffect(() => {
    if (!enabledSrc || !player.isReady()) return;

    // SubtitleSelector gives each <track> the subtitle's src as its id.
    const track = Array.from(player.getVideoElement().textTracks).find((t) => t.id === enabledSrc);
    if (!track) return;

    const onCueChange = () => {
      const active = track.activeCues?.[0] as VTTCue | undefined;
      setCue({ src: enabledSrc, text: active?.text ?? "" });
    };

    track.addEventListener("cuechange", onCueChange);
    return () => track.removeEventListener("cuechange", onCueChange);
  }, [enabledSrc, player]);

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
        className="text-center px-4 py-2 w-full max-w-[60%] font-semibold text-white 
                      [text-shadow:_0_1px_3px_rgba(0,0,0,0.8),_0_2px_8px_rgba(0,0,0,0.6)]"
        style={{ fontSize: `${subtitleSize}px` }}
        dangerouslySetInnerHTML={{ __html: subText }}
      />
    </div>
  );
};

export default SubtitleDisplay;
