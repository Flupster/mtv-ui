import { Question } from "@phosphor-icons/react";
import usePlayerStore from "@/features/Player/playerStore";
import { toggleHelp } from "@/features/Help/helpStore";
import BarButton from "./BarButton";

/** Opens the keyboard shortcuts popup. Can be hidden from inside that popup. */
const HelpButton = () => {
  const showHelpButton = usePlayerStore((s) => s.showHelpButton);
  if (!showHelpButton) return null;

  return (
    <BarButton
      className="pointer-coarse:hidden"
      aria-label="Keyboard shortcuts"
      title="Keyboard shortcuts (?)"
      onClick={toggleHelp}
    >
      <Question weight="fill" />
    </BarButton>
  );
};

export default HelpButton;
