import { ReactNode } from "react";
import {
  ArrowCounterClockwise,
  ArrowsIn,
  ArrowsInLineHorizontal,
  ArrowsInLineVertical,
  ArrowsOut,
  ArrowsOutLineHorizontal,
  ArrowsOutLineVertical,
  Ear,
  UsersThree,
  FrameCorners,
  Crop,
  type Icon,
} from "@phosphor-icons/react";
import Overlay from "@/components/ui/Overlay";
import useHotkeys from "@/hooks/useHotkeys";
import useAuthStore from "@/features/Auth/authStore";
import usePlayerStore from "@/features/Player/playerStore";
import { setHelpOpen, toggleHelp, useHelpStore } from "./helpStore";
import Switch from "@/components/ui/Switch";
import Panel from "@/components/ui/Panel";
import { LABEL } from "@/components/ui/styles";
import { formatVersion } from "@/config/version";

const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-flex min-w-6 items-center justify-center px-1.5 py-0.5 rounded-md border border-white/20 border-b-2 bg-white/10 font-sharetechmono text-[11px] text-white">
    {children}
  </kbd>
);

// ── Numpad ───────────────────────────────────────────────────────────────
// Matches Zoom.tsx. Laid out like a real numpad: 7 8 9 on top, 0 along the bottom.

type PadKey = { key: string; icon?: Icon; label?: string };

const PAD: PadKey[] = [
  { key: "7", icon: FrameCorners, label: "21:9 zoom" },
  { key: "8", icon: ArrowsOutLineVertical, label: "Taller" },
  { key: "9", icon: ArrowsOut, label: "Zoom in" },
  { key: "4", icon: ArrowsInLineHorizontal, label: "Narrower" },
  { key: "5", icon: ArrowCounterClockwise, label: "Reset" },
  { key: "6", icon: ArrowsOutLineHorizontal, label: "Wider" },
  { key: "1", icon: ArrowsIn, label: "Zoom out" },
  { key: "2", icon: ArrowsInLineVertical, label: "Shorter" },
  { key: "3", icon: Crop, label: "Auto fit" },
];

const PadButton = ({ pad, className = "" }: { pad: PadKey; className?: string }) => {
  const IconComponent = pad.icon;
  const active = !!IconComponent;
  return (
    <div
      className={`flex flex-col items-center justify-center gap-1 h-18 rounded-lg border border-b-2 ${
        active ? "border-white/20 bg-white/10 text-white" : "border-white/5 bg-white/[0.03] text-whiteish/25"
      } ${className}`}
    >
      <span className="self-start pl-2 -mb-1 font-sharetechmono text-[11px] text-whiteish/60">{pad.key}</span>
      {IconComponent && <IconComponent className="text-xl" />}
      <span className="text-[10px] leading-none text-whiteish/80">{pad.label ?? ""}</span>
    </div>
  );
};

const Numpad = () => (
  <section className="flex flex-col gap-2">
    <h3 className={LABEL}>Video zoom &amp; stretch</h3>
    <div className="grid grid-cols-3 gap-1.5 w-60">
      {PAD.map((pad) => (
        <PadButton key={pad.key} pad={pad} />
      ))}
      <PadButton pad={{ key: "0" }} className="col-span-2" />
      <PadButton pad={{ key: "." }} />
    </div>
    <p className="w-60 text-[11px] leading-snug text-whiteish/60">
      Number keys, top row or numpad (with Num Lock on). Hold <Kbd>Alt</Kbd> for finer steps. Shrinking past zero flips
      the video.
    </p>
  </section>
);

// ── Everything else ──────────────────────────────────────────────────────

type Shortcut = { keys: ReactNode; does: string };

const Group = ({ title, items }: { title: string; items: Shortcut[] }) => (
  <section className="flex flex-col gap-1.5">
    <h3 className={LABEL}>{title}</h3>
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5">
      {items.map((item) => (
        <div key={item.does} className="contents">
          <dt className="flex items-center gap-1 justify-self-start">{item.keys}</dt>
          <dd className="text-whiteish">{item.does}</dd>
        </div>
      ))}
    </dl>
  </section>
);

const GENERAL: Shortcut[] = [
  { keys: <Kbd>?</Kbd>, does: "Show these shortcuts" },
  { keys: <Kbd>A</Kbd>, does: "Analytics" },
  { keys: <Kbd>D</Kbd>, does: "Sync debug readout" },
  { keys: <Kbd>Esc</Kbd>, does: "Close a popup or menu" },
];

const SUBTITLES: Shortcut[] = [
  {
    keys: (
      <>
        <Kbd>+</Kbd> <Kbd>−</Kbd>
      </>
    ),
    does: "Subtitle size",
  },
  {
    keys: (
      <>
        <Kbd>↑</Kbd> <Kbd>↓</Kbd>
      </>
    ),
    does: "Subtitle height",
  },
];

const MOUSE: Shortcut[] = [
  { keys: <Kbd>Scroll</Kbd>, does: "Volume (hold Alt for finer)" },
  { keys: <Kbd>Double-click</Kbd>, does: "Fullscreen" },
  {
    keys: (
      <Kbd>
        Click <Ear weight="fill" className="ml-1" />
      </Kbd>
    ),
    does: "Amplify (right-click to lower)",
  },
  {
    keys: (
      <Kbd>
        Click <UsersThree weight="fill" className="ml-1" />
      </Kbd>
    ),
    does: "Jump to live",
  },
  { keys: <Kbd>Click time</Kbd>, does: "Show time remaining" },
];

const ADMIN: Shortcut[] = [
  {
    keys: (
      <>
        <Kbd>←</Kbd> <Kbd>→</Kbd>
      </>
    ),
    does: "Move everyone 5 s back / forward",
  },
  { keys: <Kbd>S</Kbd>, does: "Subtitle tracks" },
  { keys: <Kbd>O</Kbd>, does: "Upload subtitles" },
];

/** The switch that hides or shows the "?" button in the control bar. Saved across visits. */
const HelpButtonToggle = () => {
  const showHelpButton = usePlayerStore((s) => s.showHelpButton);
  const updatePlayerStore = usePlayerStore((s) => s.updatePlayerStore);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={showHelpButton}
      onClick={() => updatePlayerStore("showHelpButton", !showHelpButton)}
      className="flex items-center gap-3 px-2 py-1 -mx-2 rounded-lg cursor-pointer transition-colors hover:bg-white/5"
    >
      <Switch on={showHelpButton} />
      <span>
        Show <Kbd>?</Kbd> button in the control bar
      </span>
    </button>
  );
};

/** "?" (or the control bar button): a cheat sheet of every shortcut. */
const HotkeysHelp = () => {
  const show = useHelpStore((s) => s.open);
  const { admin } = useAuthStore();

  useHotkeys({ "?": toggleHelp });
  useHotkeys({ Escape: () => setHelpOpen(false) }, show);

  if (!show) return null;

  return (
    <Overlay>
      <Panel
        title="MTV"
        meta={formatVersion()}
        onClose={() => setHelpOpen(false)}
        className="w-[min(96vw,760px)] max-h-[85vh]"
      >
        <div className="flex flex-wrap gap-x-10 gap-y-6 p-4 overflow-y-auto scrollbar-thin">
          <Numpad />
          <div className="flex flex-1 min-w-64 flex-col gap-5">
            <Group title="General" items={GENERAL} />
            <Group title="Subtitles" items={SUBTITLES} />
            <Group title="Mouse" items={MOUSE} />
            {admin && <Group title="Admin" items={ADMIN} />}
          </div>
        </div>
        <footer className="flex items-center px-4 py-2 border-t border-white/10">
          <HelpButtonToggle />
          <span className="ml-auto text-[11px] text-whiteish/50">
            <Kbd>?</Kbd> always opens this
          </span>
        </footer>
      </Panel>
    </Overlay>
  );
};

export default HotkeysHelp;
