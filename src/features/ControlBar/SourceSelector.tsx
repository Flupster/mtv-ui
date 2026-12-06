import { HardDrives } from "@phosphor-icons/react";
import { usePlayer } from "@/features/Player/usePlayer";
import { useEffect } from "react";
import usePlayerStore, { type Strategy } from "@/features/Player/playerStore";
import { servers } from "@/config/servers";
import { setAnalytics } from "@/features/Analytics/analyticsStore";
import Menu, { MenuDivider, MenuItem, MenuLabel } from "./Menu";
import Switch from "@/components/ui/Switch";
import { logger } from "@/lib/log";

const log = logger("player");

/** One-line switch: Dialup on the left, Quality on the right. The lit side is the one that's on. */
const QualitySwitch = ({ quality, onToggle }: { quality: boolean; onToggle: () => void }) => (
  <button
    type="button"
    role="switch"
    aria-checked={quality}
    aria-label="Quality"
    title={quality ? "Quality: original stream" : "Dialup mode: low bandwidth"}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onToggle}
    className="flex w-full items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-[10px] font-semibold uppercase tracking-wide transition-colors hover:bg-white/5"
  >
    <span className={quality ? "text-whiteish/40" : "text-white"}>Dialup</span>
    <Switch on={quality} />
    <span className={quality ? "text-white" : "text-whiteish/40"}>Quality</span>
  </button>
);

const SourceSelector = () => {
  const { player, reinitialize } = usePlayer();
  const server = usePlayerStore((s) => s.server);
  const strategy = usePlayerStore((s) => s.strategy);
  const updatePlayerStore = usePlayerStore((s) => s.updatePlayerStore);

  useEffect(() => {
    setAnalytics({ source: servers.findIndex((s) => s.host === server), strategy });
  }, [server, strategy]);

  // Server switches swap the manifest into the running player, so playback carries on without a pause.
  const switchServer = (host: string) => {
    if (host === server) return;
    updatePlayerStore("server", host);
    log.info("Switching server", { host, strategy });
    player.updateSource(`https://${host}/${strategy}/stream.mpd`);
  };

  // Quality changes need a different stream, so the player restarts on it.
  const switchStrategy = (strat: Strategy) => {
    if (strat === strategy) return;
    updatePlayerStore("strategy", strat);
    log.info("Switching quality", { server, strategy: strat });
    reinitialize(`https://${server}/${strat}/stream.mpd`);
  };

  return (
    <Menu icon={<HardDrives weight="fill" />} label="Server and quality" width="w-44" align="end">
      <MenuLabel>Quality</MenuLabel>
      <QualitySwitch
        quality={strategy === "remux"}
        onToggle={() => switchStrategy(strategy === "remux" ? "dash" : "remux")}
      />
      <MenuDivider />
      <MenuLabel>Server</MenuLabel>
      {servers.map((s) => (
        <MenuItem key={s.host} active={s.host === server} onSelect={() => switchServer(s.host)}>
          <span>{s.label}</span>
          <span className="ml-auto font-sharetechmono text-[10px] text-whiteish/50">{s.location}</span>
        </MenuItem>
      ))}
    </Menu>
  );
};

export default SourceSelector;
