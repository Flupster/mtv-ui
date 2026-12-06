import { Headphones } from "@phosphor-icons/react";
import { usePlayer } from "@/features/Player/usePlayer";
import { useEffect, useState } from "react";
import { MediaInfo, MediaPlayer } from "dashjs";
import { setAnalytics } from "@/features/Analytics/analyticsStore";
import { socket } from "@/lib/socket";
import Menu, { MenuItem } from "./Menu";

const AudioSelector = () => {
  const { player } = usePlayer();
  const [audioTracks, setAudioTracks] = useState<MediaInfo[]>([]);
  const [activeTrack, setActiveTrack] = useState(-1);

  // Reads the player's current track list, so it also works from the socket handler below.
  const selectTrack = (index: number) => {
    const tracks = player.getTracksFor("audio");
    if (!tracks[index]) return;
    player.setCurrentTrack(tracks[index]);
    setActiveTrack(index);
    setAnalytics({ audioTrack: index });
  };

  useEffect(() => {
    // New stream: list its tracks and prefer English, otherwise show whichever track dash.js picked.
    const onStreamInitialized = () => {
      const tracks = player.getTracksFor("audio");
      setAudioTracks(tracks);

      const english = tracks.findIndex((track) => track.lang === "en");
      if (english !== -1) return selectTrack(english);

      const current = player.getCurrentTrackFor("audio");
      setActiveTrack(current ? tracks.findIndex((t) => t.id === current.id) : -1);
    };

    player.on(MediaPlayer.events.STREAM_INITIALIZED, onStreamInitialized);
    socket.on("change-audio-track", selectTrack);
    return () => {
      player.off(MediaPlayer.events.STREAM_INITIALIZED, onStreamInitialized);
      socket.off("change-audio-track", selectTrack);
    };
  }, [player]);

  if (audioTracks.length < 2) return null;

  return (
    <Menu icon={<Headphones weight="fill" />} label="Audio track" width="w-28">
      {audioTracks.map((track, index) => (
        <MenuItem key={index} active={index === activeTrack} onSelect={() => selectTrack(index)}>
          {track.lang || `Track ${index + 1}`}
        </MenuItem>
      ))}
    </Menu>
  );
};

export default AudioSelector;
