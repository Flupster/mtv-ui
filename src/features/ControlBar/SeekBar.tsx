import { MediaPlayer, PlaybackTimeUpdatedEvent } from "dashjs";
import { usePlayer } from "@/features/Player/usePlayer";
import { useEffect, useState } from "react";
import { socket } from "@/lib/socket";

const SeekBar = () => {
  const { player } = usePlayer();
  const [progress, setProgress] = useState(0);
  const [transProgress, setTransProgress] = useState<number | null>(null);

  useEffect(() => {
    const updateProgress = (time: PlaybackTimeUpdatedEvent) => {
      if (!time.time) return;
      setProgress((time.time / (time.time + time.timeToEnd)) * 100);
    };

    const updateTransProgress = (data: FfmpegProgress | null) => {
      if (!data) return setTransProgress(null);
      setTransProgress(data.percent > 95 ? null : data.percent);
    };

    socket.on("ffmpeg-progress", updateTransProgress);
    player.on(MediaPlayer.events.PLAYBACK_TIME_UPDATED, updateProgress);
    return () => {
      socket.off("ffmpeg-progress", updateTransProgress);
      player.off(MediaPlayer.events.PLAYBACK_TIME_UPDATED, updateProgress);
    };
  }, [player]);

  return (
    <div className="w-full bg-white/20 h-1.5 mx-2 rounded-full max-sm:order-first max-sm:basis-full max-sm:mx-0 max-sm:mt-2 overflow-hidden relative">
      <div className="bg-white/50 h-1.5 absolute top-0 left-0 z-10" style={{ width: `${transProgress ?? 0}%` }} />
      <div className="bg-whiteish h-1.5 absolute top-0 left-0 z-20" style={{ width: `${progress}%` }} />
    </div>
  );
};

export default SeekBar;
