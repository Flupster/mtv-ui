import { useEffect } from "react";
import Viewers from "./Viewers";
import Duration from "./Duration";
import SeekBar from "./SeekBar";
import Fullscreen from "./Fullscreen";
import Amplifier from "./Amplifier";
import Volume from "./Volume";
import AudioSelector from "./AudioSelector";
import SubtitleSelector from "./SubtitleSelector";
import SourceSelector from "./SourceSelector";
import Auth from "./Auth";
import MediaTitle from "./MediaTitle";
import UnmuteHint from "./UnmuteHint";
import HelpButton from "./HelpButton";
import {
  onRevealingPointerDown,
  setControlBarHovering,
  shouldSwallowClick,
  showControlBar,
  useControlBarVisible,
} from "./controlBarStore";

const ControlBar = () => {
  const visible = useControlBarVisible();

  // Pointer movement, taps and Tab (keyboard navigation) reveal the bar.
  // Other keys don't, so hotkeys don't pop it up over the video.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === "Tab" && showControlBar();

    window.addEventListener("pointermove", showControlBar);
    window.addEventListener("pointerdown", onRevealingPointerDown, { capture: true });
    window.addEventListener("keydown", onKeyDown);
    showControlBar();
    return () => {
      window.removeEventListener("pointermove", showControlBar);
      window.removeEventListener("pointerdown", onRevealingPointerDown, { capture: true });
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      className="absolute bottom-0 left-0 w-full justify-items-center text-center"
      onClickCapture={(e) => {
        if (!shouldSwallowClick()) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <UnmuteHint />
      <MediaTitle />
      <div
        inert={!visible}
        className="w-full gap-4 [text-shadow:_0_1px_0_rgb(0_0_0_/_50%)] bg-linear-to-t from-black/60 to-transparent text-whiteish text-2xl px-3 sm:px-4 max-sm:gap-x-3 max-sm:pb-1 min-h-10 select-none flex flex-wrap sm:flex-nowrap items-center transition-opacity duration-1000"
        style={{ opacity: visible ? 1 : 0 }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setControlBarHovering(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setControlBarHovering(false)}
      >
        <Volume />
        <Amplifier />
        <Auth />
        <Viewers />

        <SeekBar />
        <Duration />
        <HelpButton />
        <AudioSelector />
        <SubtitleSelector />
        <SourceSelector />
        <Fullscreen />
      </div>
    </div>
  );
};

export default ControlBar;
