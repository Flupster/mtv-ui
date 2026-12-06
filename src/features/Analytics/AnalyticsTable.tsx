import { useEffect, useState } from "react";
import { socket } from "@/lib/socket";
import useAuthStore from "@/features/Auth/authStore";
import { Spinner } from "@phosphor-icons/react";
import { LABEL } from "@/components/ui/styles";
import { desyncTone, formatNumber, isValidDesync } from "./format";

type Value = string | number | boolean | string[] | null;
type Row = Record<string, Value>;

const POLL_MS = 1000;

// Friendly column names. Columns the server sends that aren't listed here show under their raw key.
const LABELS: Record<string, string> = {
  user: "User",
  ip: "IP",
  time: "Time",
  desync: "Desync",
  syncing: "Syncing",
  timeDesync: "Clock offset",
  latency: "Latency",
  buffered: "Buffer",
  bandwidth: "Bandwidth",
  totalBytes: "Downloaded",
  loadTime: "Load time",
  source: "Server",
  strategy: "Quality",
  volume: "Volume",
  amplitude: "Amp",
  audioTrack: "Audio",
  subtitleTrack: "Subtitles",
  paused: "Paused",
  fullscreen: "Fullscreen",
};

const Cell = ({ k, value }: { k: string; value: Value }) => {
  if (typeof value === "boolean") {
    return (
      <span
        title={value ? "yes" : "no"}
        className={`inline-block size-2 rounded-full ${value ? "bg-emerald-400" : "bg-white/15"}`}
      />
    );
  }
  if (typeof value === "number") {
    if (k === "desync") {
      // Out-of-range readings show as "–"; the raw value stays available on hover.
      return isValidDesync(value) ? (
        <span className={desyncTone(value)}>{formatNumber(k, value)}</span>
      ) : (
        <span title={value === -1 ? undefined : `${value.toFixed(0)} ms`}>–</span>
      );
    }
    return <span>{formatNumber(k, value)}</span>;
  }
  if (Array.isArray(value)) return <>{value.join(", ")}</>;
  return <>{value || "–"}</>;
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

  // Known columns first in a sensible order, then anything else the server sends.
  const keys = Object.keys(rows[0]);
  const columns = [...Object.keys(LABELS).filter((k) => keys.includes(k)), ...keys.filter((k) => !(k in LABELS))];

  return (
    <div className="overflow-auto scrollbar-thin">
      <table className="w-full border-collapse tabular-nums">
        <thead className="sticky top-0 bg-black/60 backdrop-blur-md">
          <tr>
            {columns.map((k) => (
              <th key={k} className={`px-2 py-1.5 text-left whitespace-nowrap ${LABEL}`}>
                {LABELS[k] ?? k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const isMe = !!user && row.user === user.name;
            return (
              <tr
                key={i}
                className={`border-t border-white/5 transition-colors ${
                  isMe ? "bg-white/10 text-white" : "hover:bg-white/5"
                }`}
              >
                {columns.map((k) => (
                  <td key={k} className="px-2 py-1 whitespace-nowrap">
                    {k === "user" ? (
                      <div className="max-w-40 truncate font-medium" title={String(row[k] ?? "")}>
                        <Cell k={k} value={row[k]} />
                      </div>
                    ) : (
                      <Cell k={k} value={row[k]} />
                    )}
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
