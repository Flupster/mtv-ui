import { usePlayer } from "@/features/Player/usePlayer";
import { useEffect } from "react";
import { setAnalytics } from "@/features/Analytics/analyticsStore";
import { Subtitles } from "@phosphor-icons/react";
import useSubtitleStore from "@/features/Subtitles/subtitleStore";
import Menu, { MenuItem } from "./Menu";

const SubtitleSelector = () => {
  const { player } = usePlayer();
  const subtitles = useSubtitleStore((s) => s.subtitles);
  const setEnabled = useSubtitleStore((s) => s.setEnabled);
  const subtitlesEnabled = subtitles.some((s) => s.enabled);

  const removeTracks = () => {
    if (!player.isReady()) return;
    player
      .getVideoElement()
      .querySelectorAll("track")
      .forEach((track) => track.remove());
  };

  // The server cleared the subtitles: drop the tracks we added to the video.
  useEffect(() => {
    if (!subtitles.length) removeTracks();
  }, [subtitles.length]);

  const selectSubtitle = (sub: Subtitle | null) => {
    removeTracks();
    setEnabled(null);
    setAnalytics({ subtitleTrack: "" });

    if (!sub || !player.isReady()) return;

    const track = document.createElement("track");
    track.kind = "subtitles";
    track.label = sub.label ?? sub.lang;
    track.src = sub.src;
    track.id = sub.src; // SubtitleDisplay finds the track by this id.
    player.getVideoElement().appendChild(track);

    // "hidden" loads the cues without the browser drawing them; SubtitleDisplay draws them itself.
    track.track.mode = "hidden";

    setEnabled(sub.src);
    setAnalytics({ subtitleTrack: track.label });
  };

  if (!subtitles.length) return null;

  return (
    <Menu icon={<Subtitles weight="fill" />} label="Subtitles" width="w-42">
      <MenuItem active={!subtitlesEnabled} onSelect={() => selectSubtitle(null)}>
        off
      </MenuItem>
      {subtitles
        .filter((s) => s.available)
        .map((s) => (
          <MenuItem key={s.src} active={s.enabled} onSelect={() => selectSubtitle(s)}>
            {s.label ?? s.lang}
          </MenuItem>
        ))}
    </Menu>
  );
};

export default SubtitleSelector;
