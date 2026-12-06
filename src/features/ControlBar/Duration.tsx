import { useEffect, useState } from "react";
import { usePlayer } from "@/features/Player/usePlayer";
import { PlaybackTimeUpdatedEvent } from "dashjs";
import { socket } from "@/lib/socket";

const secondsToTime = (s: number): string => {
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = Math.floor(s % 60);

  return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, "0")).join(":");
};

type DurationProps = {
  time: number;
  duration: number;
  showRemaining: boolean;
  className?: string;
};

const DurationSpans = ({ time, duration, showRemaining, className }: DurationProps) => {
  if (duration < 0) {
    return <div className={className}>{secondsToTime(time)}</div>;
  }

  if (showRemaining) {
    return (
      <div className={className}>
        <span className="max-sm:hidden">{secondsToTime(time)} </span>- {secondsToTime(duration - time)}
      </div>
    );
  }

  return (
    <div className={className}>
      {secondsToTime(time)}
      <span className="max-sm:hidden"> / {secondsToTime(duration)}</span>
    </div>
  );
};

const Duration = () => {
  const { player } = usePlayer();
  const [time, setTime] = useState(0);
  const [showRemaining, setShowRemaining] = useState(false);
  const [duration, setDuration] = useState(Infinity);
  const [tcDuration, setTcDuration] = useState(0);

  useEffect(() => {
    const updateDuration = (data: PlaybackTimeUpdatedEvent) => {
      if (!player || !player.isReady()) return;

      const dashDuration = player.getDashAdapter().getDuration();

      setTime(data.time ?? 0);
      setDuration(dashDuration < 86400 ? dashDuration : Infinity);
    };

    const onFfmpegProgress = (data: FfmpegProgress) => {
      const [hours, minutes, seconds] = data.timemark.split(":").map(Number);
      const totalSeconds = hours * 3600 + minutes * 60 + seconds;
      setTcDuration(totalSeconds);
    };

    const onFfmpegStart = () => {
      setDuration(Infinity);
      setTcDuration(0);
    };

    socket.on("ffmpeg-progress", onFfmpegProgress);
    player.on("playbackTimeUpdated", updateDuration);
    socket.on("ffmpeg-start", onFfmpegStart);
    return () => {
      socket.off("ffmpeg-progress", onFfmpegProgress);
      player.off("playbackTimeUpdated", updateDuration);
      socket.off("ffmpeg-start", onFfmpegStart);
    };
  }, []);

  return (
    <div
      className="flex pr-2 max-sm:mr-auto justify-center text-sm font-semibold text-nowrap cursor-pointer select-none font-sharetechmono"
      onClick={() => setShowRemaining((prev) => !prev)}
    >
      <DurationSpans
        time={time}
        duration={duration === Infinity ? tcDuration : duration}
        showRemaining={showRemaining}
      />
    </div>
  );
};

export default Duration;
