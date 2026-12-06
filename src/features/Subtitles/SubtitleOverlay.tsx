import { useState } from "react";
import Overlay from "@/components/ui/Overlay";
import useAuthStore from "@/features/Auth/authStore";
import useSubtitleStore from "./subtitleStore";
import useHotkeys from "@/hooks/useHotkeys";
import Panel from "@/components/ui/Panel";
import Switch from "@/components/ui/Switch";

const setAvailable = (src: string, available: boolean) =>
  useSubtitleStore.setState((state) => ({
    subtitles: state.subtitles.map((sub) => (sub.src === src ? { ...sub, available } : sub)),
  }));

/**
 * Admin panel (S): choose which of the stream's subtitle tracks appear in your subtitle menu.
 * Only English tracks are listed there by default.
 */
const SubtitleOverlay = () => {
  const [show, setShow] = useState(false);
  const admin = useAuthStore((s) => s.admin);
  const subtitles = useSubtitleStore((s) => s.subtitles);

  useHotkeys({ s: () => setShow((prev) => !prev) }, admin);
  useHotkeys({ Escape: () => setShow(false) }, admin && show);

  if (!admin || !show) return null;

  const shown = subtitles.filter((s) => s.available).length;

  return (
    <Overlay>
      <Panel
        title="Subtitle tracks"
        meta={subtitles.length ? `${shown} of ${subtitles.length} in menu` : undefined}
        onClose={() => setShow(false)}
        className="w-[min(92vw,420px)] max-h-[60vh]"
      >
        {subtitles.length === 0 ? (
          <p className="px-3 py-8 text-center text-whiteish/50">This stream has no subtitle tracks.</p>
        ) : (
          <ul className="flex flex-col gap-0.5 p-1 overflow-y-auto scrollbar-thin">
            {subtitles.map((sub) => (
              <li key={sub.src}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sub.available}
                  onClick={() => setAvailable(sub.src, !sub.available)}
                  className="flex w-full items-center gap-3 px-2 py-1.5 rounded-lg cursor-pointer text-left transition-colors hover:bg-white/5"
                >
                  <span className={`truncate ${sub.available ? "text-white" : ""}`}>{sub.label ?? sub.lang}</span>
                  <span className="font-sharetechmono text-[10px] uppercase text-whiteish/50">{sub.lang}</span>
                  <span className="ml-auto flex items-center">
                    <Switch on={sub.available} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="px-3 py-2 border-t border-white/10 text-[11px] text-whiteish/50">
          Switched-on tracks show in your subtitle menu.
        </p>
      </Panel>
    </Overlay>
  );
};

export default SubtitleOverlay;
