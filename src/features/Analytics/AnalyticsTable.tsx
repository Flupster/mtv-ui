import { useEffect, useState, type ReactNode } from "react";
import { socket } from "@/lib/socket";
import useAuthStore from "@/features/Auth/authStore";
import { ArrowsClockwise, CornersOut, EyeSlash, Pause, Play, SpeakerSlash, Spinner } from "@phosphor-icons/react";
import { LABEL } from "@/components/ui/styles";
import { compareVersions, desyncTone, formatNumber, isValidDesync, splitVersion } from "./format";

type Value = string | number | boolean | string[] | null | undefined;
type Row = Record<string, Value>;

const POLL_MS = 1000;
const DASH = "–";

const num = (row: Row, k: string) => (typeof row[k] === "number" ? (row[k] as number) : undefined);
const fmt = (row: Row, k: string) => {
  const v = num(row, k);
  return v === undefined ? DASH : formatNumber(k, v);
};
const text = (v: Value) => {
  if (Array.isArray(v)) return v.join(", ");
  if (v === null || v === undefined) return "";
  return String(v).trim();
};

/** A cell with a main value and a fainter second line. */
const Stack = ({ main, sub, title }: { main: ReactNode; sub?: ReactNode; title?: string }) => (
  <div className="flex flex-col leading-tight" title={title}>
    <span>{main}</span>
    {sub !== undefined && <span className="text-[10px] text-whiteish/50">{sub}</span>}
  </div>
);

const Desync = ({ ms }: { ms: number | undefined }) => {
  if (ms === undefined || !isValidDesync(ms)) {
    // Out-of-range readings are broken, not drift: show a dash with the raw value on hover.
    return <span title={ms === undefined || ms === -1 ? undefined : `${ms.toFixed(0)} ms`}>{DASH}</span>;
  }
  return <span className={desyncTone(ms)}>{formatNumber("desync", ms)}</span>;
};

const StatusIcon = ({
  on,
  label,
  warn = false,
  children,
}: {
  on: boolean;
  label: string;
  /** Show in amber when on: something the viewer probably doesn't know about. */
  warn?: boolean;
  children: ReactNode;
}) => (
  <span title={label} aria-label={label} className={on ? (warn ? "text-amber-300" : "text-white") : "text-white/15"}>
    {children}
  </span>
);

const mutedLabel = (row: Row) => {
  if (row.autoMuted) return "Muted: the browser blocked sound and they haven't clicked yet";
  if (row.muted) return "Muted";
  return "Not muted";
};

/** Buffer, with "2 stalls · 0.4% dropped" underneath when there are any; amber once playback is clearly struggling. */
const Playback = ({ row }: { row: Row }) => {
  const stalls = num(row, "stalls");
  const dropped = num(row, "droppedFrames");
  const parts: string[] = [];
  // Only mention problems, so rows where playback is fine stay clean.
  if (stalls) parts.push(`${stalls} ${stalls === 1 ? "stall" : "stalls"}`);
  if (dropped !== undefined && dropped >= 0.001) parts.push(`${(dropped * 100).toFixed(1)}% dropped`);
  const struggling = (stalls ?? 0) >= 3 || (dropped ?? 0) >= 0.02;
  return (
    <Stack
      main={fmt(row, "buffered")}
      sub={parts.length ? <span className={struggling ? "text-amber-300" : ""}>{parts.join(" · ")}</span> : undefined}
      title="Seconds buffered; stalls in the last 10 minutes and frames dropped since the page loaded"
    />
  );
};

type Column = {
  label: string;
  /** The server's keys this column shows, so they aren't repeated as extra columns. */
  keys: string[];
  render: (row: Row, ctx: { newest: string }) => ReactNode;
};

const COLUMNS: Column[] = [
  {
    label: "Status",
    keys: ["paused", "syncing", "fullscreen", "muted", "autoMuted", "hidden"],
    render: (row) => (
      <div className="flex items-center gap-1.5 text-sm">
        <StatusIcon on label={row.paused ? "Paused" : "Playing"}>
          {row.paused ? <Pause weight="fill" /> : <Play weight="fill" className="text-emerald-400" />}
        </StatusIcon>
        <StatusIcon on={!!row.syncing} label={row.syncing ? "Syncing" : "Not syncing"}>
          <ArrowsClockwise weight="bold" className={row.syncing ? "animate-spin" : ""} />
        </StatusIcon>
        <StatusIcon on={!!row.fullscreen} label={row.fullscreen ? "Fullscreen" : "Windowed"}>
          <CornersOut weight="bold" />
        </StatusIcon>
        <StatusIcon on={!!row.muted || !!row.autoMuted} warn={!!row.autoMuted} label={mutedLabel(row)}>
          <SpeakerSlash weight="bold" />
        </StatusIcon>
        <StatusIcon on={!!row.hidden} label={row.hidden ? "Tab in the background" : "Tab visible"}>
          <EyeSlash weight="bold" />
        </StatusIcon>
      </div>
    ),
  },
  { label: "Time", keys: ["time"], render: (row) => fmt(row, "time") },
  {
    label: "Sync",
    keys: ["desync", "timeDesync"],
    render: (row) => (
      <Stack
        main={<Desync ms={num(row, "desync")} />}
        sub={`clock ${fmt(row, "timeDesync")}`}
        title="Desync from the stream, and this viewer's clock offset from the server"
      />
    ),
  },
  {
    label: "Network",
    keys: ["latency", "bandwidth"],
    render: (row) => <Stack main={fmt(row, "latency")} sub={fmt(row, "bandwidth")} title="Latency, bandwidth" />,
  },
  { label: "Buffer", keys: ["buffered", "stalls", "droppedFrames"], render: (row) => <Playback row={row} /> },
  {
    label: "Stream",
    keys: ["source", "strategy"],
    render: (row) => <Stack main={fmt(row, "source")} sub={text(row.strategy) || DASH} title="Server, quality" />,
  },
  {
    label: "Audio",
    keys: ["volume", "amplitude", "audioTrack", "subtitleTrack"],
    render: (row) => {
      const amp = num(row, "amplitude");
      const subs = text(row.subtitleTrack);
      return (
        <Stack
          main={
            <>
              {fmt(row, "volume")}
              {amp !== undefined && amp !== 1 && <span className="text-amber-300"> · {fmt(row, "amplitude")}</span>}
            </>
          }
          sub={`track ${fmt(row, "audioTrack")}${subs ? ` · subs ${subs}` : ""}`}
          title="Volume and amplification, audio track and subtitles"
        />
      );
    },
  },
  {
    label: "Data",
    keys: ["totalBytes", "loadTime"],
    render: (row) => (
      <Stack main={fmt(row, "totalBytes")} sub={`load ${fmt(row, "loadTime")}`} title="Downloaded, load time" />
    ),
  },
  {
    label: "Version",
    keys: ["version"],
    render: (row, { newest }) => {
      const { name, commit } = splitVersion(text(row.version));
      if (!name) return <span title="This viewer's app is too old to report its version">{DASH}</span>;
      const behind = compareVersions(name, newest) < 0;
      return (
        <Stack
          main={<span className={behind ? "text-amber-300" : ""}>{name}</span>}
          sub={commit || undefined}
          title={behind ? `Behind ${newest}: they need to reload` : text(row.version)}
        />
      );
    },
  },
];

/** Keys shown by the user column or one of the grouped columns. Anything else the server sends gets its own column. */
const KNOWN = new Set(["user", "ip", "browser", ...COLUMNS.flatMap((c) => c.keys)]);

const Cell = ({ value }: { value: Value }) => {
  if (typeof value === "boolean") return <>{value ? "yes" : "no"}</>;
  if (typeof value === "number") return <>{value.toFixed(2)}</>;
  return <>{text(value) || DASH}</>;
};

const AnalyticsTable = ({ onCount }: { onCount?: (count: number) => void }) => {
  const { user } = useAuthStore();
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    const poll = () =>
      socket.emit("analytics", (data) => {
        setRows(data as unknown as Row[]); // read generically: the server may add columns
        onCount?.(data.length);
      });
    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => clearInterval(interval);
  }, [onCount]);

  if (rows.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-whiteish/60">
        <Spinner className="animate-spin text-base" />
        Waiting for analytics…
      </div>
    );
  }

  const extras = Object.keys(rows[0]).filter((k) => !KNOWN.has(k));
  const newest = rows
    .map((r) => splitVersion(text(r.version)).name)
    .reduce((a, b) => (compareVersions(b, a) > 0 ? b : a), "");

  return (
    <div className="overflow-auto scrollbar-thin">
      <table className="w-full border-collapse tabular-nums">
        <thead className="sticky top-0 z-10 bg-black/60 backdrop-blur-md">
          <tr>
            {["User", ...COLUMNS.map((c) => c.label), ...extras].map((label) => (
              <th key={label} className={`px-3 py-1.5 text-left whitespace-nowrap ${LABEL}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const name = text(row.user).replace(/^-$/, ""); // the server sends "-" for viewers who aren't signed in
            const ip = text(row.ip);
            const details = [text(row.browser), ip].filter(Boolean).join(" · ");
            const isMe = !!user && name === user.name;
            return (
              <tr
                key={i}
                className={`border-t border-white/5 transition-colors ${
                  isMe ? "bg-white/10 text-white" : "hover:bg-white/5"
                }`}
              >
                <td className="px-3 py-1.5 whitespace-nowrap">
                  <div className="max-w-44" title={[name, text(row.browser), ip].filter(Boolean).join("\n")}>
                    <Stack
                      main={
                        name ? (
                          <span className="block truncate font-medium">{name}</span>
                        ) : (
                          <i className="text-whiteish/50">Guest</i>
                        )
                      }
                      sub={details ? <span className="block truncate">{details}</span> : undefined}
                    />
                  </div>
                </td>
                {COLUMNS.map((c) => (
                  <td key={c.label} className="px-3 py-1.5 whitespace-nowrap">
                    {c.render(row, { newest })}
                  </td>
                ))}
                {extras.map((k) => (
                  <td key={k} className="px-3 py-1.5 whitespace-nowrap">
                    <Cell value={row[k]} />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default AnalyticsTable;
