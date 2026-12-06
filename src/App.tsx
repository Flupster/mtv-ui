import { useEffect } from "react";
import { PlayerProvider } from "@/features/Player/PlayerContext";
import ControlBar from "@/features/ControlBar/ControlBar";
import SyncController from "@/features/Sync/SyncController";
import Zoom from "@/features/Player/Zoom";
import Analytics from "@/features/Analytics/Analytics";
import { socket } from "@/lib/socket";
import AnalyticsOverlay from "@/features/Analytics/AnalyticsOverlay";
import HotkeysHelp from "@/features/Help/HotkeysHelp";
import SubtitleOverlay from "@/features/Subtitles/SubtitleOverlay";
import CodecUnsupported from "@/features/Player/CodecUnsupported";
import Toaster from "@/components/ui/Toaster";
import NotLiveDisplay from "@/features/NotLive/NotLiveDisplay";
import SubtitleDisplay from "@/features/Subtitles/SubtitleDisplay";
import AddSubtitleOverlay from "@/features/Subtitles/AddSubtitleOverlay";

const reload = () => window.location.reload();

const App = () => {
  useEffect(() => {
    socket.on("reload", reload);
    return () => {
      socket.off("reload", reload);
    };
  }, []);

  return (
    <>
      <Toaster />
      <PlayerProvider>
        <SyncController />
        <ControlBar />
        <Zoom />

        <Analytics />
        <AnalyticsOverlay />
        <HotkeysHelp />

        <CodecUnsupported />
        <NotLiveDisplay />

        <SubtitleDisplay />
        <AddSubtitleOverlay />
        <SubtitleOverlay />
      </PlayerProvider>
    </>
  );
};

export default App;
