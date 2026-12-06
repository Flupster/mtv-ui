import { SpeakerHigh, SpeakerLow, SpeakerX } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { usePlayer } from "@/features/Player/usePlayer";
import { MediaPlayer } from "dashjs";
import usePlayerStore from "@/features/Player/playerStore";
import BarButton from "./BarButton";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// Firefox reports wheel deltas in lines rather than pixels.
const LINE_HEIGHT_PX = 16;

const Volume = () => {
  const { player } = usePlayer();
  const volume = usePlayerStore((s) => s.volume);
  const updatePlayerStore = usePlayerStore((s) => s.updatePlayerStore);
  const [muted, setMuted] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const onVolumeChange = () => {
      updatePlayerStore("volume", player.getVolume() * 100);
      setMuted(player.isMuted());
    };

    // Restore the saved volume.
    player.setVolume(clamp(usePlayerStore.getState().volume / 100));

    player.on(MediaPlayer.events.PLAYBACK_VOLUME_CHANGED, onVolumeChange);
    player.on(MediaPlayer.events.STREAM_INITIALIZED, onVolumeChange);
    return () => {
      player.off(MediaPlayer.events.PLAYBACK_VOLUME_CHANGED, onVolumeChange);
      player.off(MediaPlayer.events.STREAM_INITIALIZED, onVolumeChange);
    };
  }, [player, updatePlayerStore]);

  /*
   * Change volume with the scroll wheel; hold Alt for finer steps.
   * Not while scrolling inside an overlay, which needs the wheel for itself.
   */
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-overlay]")) return;
      const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * LINE_HEIGHT_PX : e.deltaY;
      player.setVolume(clamp(player.getVolume() - delta / (e.altKey ? 6000 : 3000)));
    };

    document.addEventListener("wheel", onWheel);
    return () => document.removeEventListener("wheel", onWheel);
  }, [player]);

  const Icon = muted || volume === 0 ? SpeakerX : volume < 50 ? SpeakerLow : SpeakerHigh;
  const label = muted ? "Unmute" : "Mute";

  return (
    <div className="flex items-center" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <BarButton aria-label={label} title={label} onClick={() => player.setMute(!player.isMuted())}>
        <Icon weight="fill" />
      </BarButton>
      <input
        aria-label="Volume"
        type="range"
        min="0"
        max="100"
        value={volume}
        onChange={(e) => player.setVolume(clamp(Number(e.target.value) / 100))}
        // Drop focus after dragging so arrow-key hotkeys go back to the page.
        onPointerUp={(e) => e.currentTarget.blur()}
        className={`volume-slider ${hovered ? "w-32 opacity-90 ml-3" : "w-0 opacity-0"}`}
        style={{
          background: `linear-gradient(to right, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.8) ${volume}%, rgba(255, 255, 255, 0.2) ${volume}%, rgba(255, 255, 255, 0.2) 100%)`,
        }}
      />
    </div>
  );
};

export default Volume;
