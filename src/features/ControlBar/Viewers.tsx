import { socket } from "@/lib/socket";
import { useEffect, useState } from "react";
import { User, Users, UsersThree } from "@phosphor-icons/react";
import { usePlayer } from "@/features/Player/usePlayer";
import BarButton from "./BarButton";

const ViewerIcon = ({ viewers }: { viewers: number }) => {
  switch (viewers) {
    case 1:
      return <User weight="fill" />;
    case 2:
      return <Users weight="fill" />;
    default:
      return <UsersThree weight="fill" />;
  }
};

const Viewers = () => {
  const [viewers, setViewers] = useState(0);
  const { player } = usePlayer();

  const jumpToLive = () => {
    if (!window.syncer || !player.isReady()) return;
    window.syncer.seekToLive();
  };

  useEffect(() => {
    socket.on("viewer-count", setViewers);
    return () => {
      socket.off("viewer-count", setViewers);
    };
  }, []);

  return (
    <BarButton title={`${viewers} watching. Click to jump to live`} onClick={jumpToLive}>
      <ViewerIcon viewers={viewers} />
      <div className="text-base font-semibold font-square pt-1 pl-0.5">{viewers}</div>
    </BarButton>
  );
};

export default Viewers;
