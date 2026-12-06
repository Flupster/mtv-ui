import { usePlayer } from "@/features/Player/usePlayer";
import { useRef, useState } from "react";
import { Ear } from "@phosphor-icons/react";
import { setAnalytics } from "@/features/Analytics/analyticsStore";

const Amplifier = () => {
  const { videoRef } = usePlayer();
  const [level, setLevel] = useState(0);
  // Built on the first click (an AudioContext needs a user gesture) and kept for the page's lifetime:
  // a video element can only ever be routed into one AudioContext.
  const gainRef = useRef<GainNode | null>(null);

  const getGain = () => {
    if (gainRef.current) return gainRef.current;
    if (!videoRef.current) return null;

    const context = new AudioContext();
    const source = context.createMediaElementSource(videoRef.current);
    const gain = context.createGain();
    source.connect(gain);
    gain.connect(context.destination);

    gainRef.current = gain;
    return gain;
  };

  const changeLevel = (delta: number) => {
    const gainNode = getGain();
    if (!gainNode) return;

    const next = level + delta;
    const gain = next > 0 ? 1 + next : Math.max(0.1, 1 + next * 0.1);
    gainNode.gain.value = gain;
    setAnalytics({ amplitude: gain });
    setLevel(next);
  };

  const onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    changeLevel(-1);
  };

  const intensity = Math.abs(level) * 25;
  const red = level > 0 ? 159 : 159 - intensity;
  const blue = level < 0 ? 189 : 189 - intensity;
  const green = 173 - intensity;
  const color = `rgb(${red}, ${green}, ${blue})`;

  return (
    <div className="cursor-pointer" onClick={() => changeLevel(1)} onContextMenu={onContextMenu} style={{ color }}>
      <div className="flex items-center justify-center">
        <Ear />
        {level !== 0 && <div className="text-sm font-semibold">{level}</div>}
      </div>
    </div>
  );
};

export default Amplifier;
