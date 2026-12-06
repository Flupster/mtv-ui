import { servers } from "@/config/servers";

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const clock = (s: number) => `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;

/** A desync this far off (either way) is a broken reading, not a real drift. */
export const MAX_DESYNC_MS = 60_000;

/** Whether a desync value is worth showing: set, and within a minute either way. */
export const isValidDesync = (ms: number) => ms !== -1 && Math.abs(ms) < MAX_DESYNC_MS;

/** Format one analytics value for the table; -1 means "no value yet". */
export const formatNumber = (key: string, v: number): string => {
  if (v === -1) return "–";
  switch (key) {
    case "time":
      return clock(v);
    case "desync":
      return isValidDesync(v) ? `${v.toFixed(0)} ms` : "–";
    case "loadTime":
      return `${v.toFixed(0)} ms`;
    case "timeDesync":
      // "+ 0" turns a rounded -0.00 into 0.00.
      return `${(+(v / 1000).toFixed(2) + 0).toFixed(2)} s`;
    case "latency":
      return `${(v * 1000).toFixed(1)} ms`;
    case "buffered":
      return `${v.toFixed(1)} s`;
    case "bandwidth":
      return `${(v / 125000).toFixed(1)} Mbps`;
    case "totalBytes":
      return v >= 1073741824 ? `${(v / 1073741824).toFixed(2)} GB` : `${(v / 1048576).toFixed(1)} MB`;
    case "volume":
      return `${(v * 100).toFixed(0)}%`;
    case "amplitude":
      return `${v.toFixed(1)}×`;
    case "source":
      return servers[v]?.label ?? "–";
    case "audioTrack":
      return v.toFixed(0);
    default:
      return v.toFixed(2);
  }
};

// Green when in sync, amber when drifting, red when well off.
export const desyncTone = (ms: number) => {
  const abs = Math.abs(ms);
  if (abs < 250) return "text-emerald-400";
  if (abs < 1000) return "text-amber-300";
  return "text-red-400";
};

/** Splits a reported version like "v1.2.0-dev · d03e6f9*" into its name and commit. */
export const splitVersion = (version: string) => {
  const [name = "", commit = ""] = version.split(" · ");
  return { name: name.trim(), commit: commit.trim() };
};

/** The [major, minor, patch] of a version name like "v1.2.0-dev", or null if it isn't one. */
const semver = (name: string) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(name);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};

/** Compares two version names by their numbers; names that aren't versions sort first. */
export const compareVersions = (a: string, b: string) => {
  const x = semver(a);
  const y = semver(b);
  if (!x || !y) return (x ? 1 : 0) - (y ? 1 : 0);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
