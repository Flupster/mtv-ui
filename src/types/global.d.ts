/** Injected at build time by vite.config.ts; read them through src/config/version.ts. */
declare const __APP_VERSION__: string;
declare const __GIT_COMMIT__: string;
declare const __GIT_DIRTY__: boolean;

type Subtitle = {
  src: string;
  lang: string;
  label?: string;
  available: boolean;
  enabled: boolean;
};

type SocketSubtitle = {
  id?: string;
  srclang: string;
  label: string;
  default: boolean;
  data: string;
};

type FfmpegProgress = {
  frames: number;
  currentFps: number;
  currentKbps: number;
  targetSize: number;
  timemark: string;
  percent: number;
};

/** What each client reports about itself (see stores/analytics.ts); shown in the analytics table. */
type AnalyticsData = {
  user: string;
  volume: number;
  amplitude: number;
  /** Index into `servers` (stores/player.ts). */
  source: number;
  strategy: "dash" | "remux";
  time: number;
  subtitleTrack: string;
  audioTrack: number;
  fullscreen: boolean;
  syncing: boolean;
  paused: boolean;
  buffered: number;
  loadTime: number;
  desync: number;
  latency: number;
  timeDesync: number;
  bandwidth: number;
  totalBytes: number;
  /** The app build, as formatVersion() shows it, e.g. "v1.2.0 · d03e6f9". */
  version: string;
  /** The video is muted, whatever the volume says. */
  muted: boolean;
  /** Muted by us because the browser blocked sound; waiting for the viewer's first click. */
  autoMuted: boolean;
  /** The tab is in the background. */
  hidden: boolean;
  /** Times playback stalled for lack of buffered video in the last 10 minutes. */
  stalls: number;
  /** Share of video frames the browser dropped since the page loaded, 0–1; -1 if unknown. */
  droppedFrames: number;
  /** Short browser and OS, e.g. "Edge 131 · Linux". */
  browser: string;
};

/** A row of the analytics table: a client's report, plus what the server adds. */
type AnalyticsRow = AnalyticsData & { ip?: string | string[] };

type SessionData = {
  user: {
    name: string;
    email: string;
    picture: string;
    sub: string;
    iat: number;
    exp: number;
    jti: string;
  } | null;
  admin: boolean;
};

type ServerToClientEvents = {
  ["subs"]: (subtitles: SocketSubtitle[]) => void;
  ["sub"]: (subtitle: SocketSubtitle) => void;
  ["clear-subs"]: () => void;
  ["start-time"]: (starttime: number) => void;
  ["viewer-count"]: (count: number) => void;
  ["change-audio-track"]: (track: number) => void;
  ["reload"]: () => void;
  ["start-sync"]: () => void;
  ["title"]: (title: string) => void;
  ["set-strategy"]: (strategy: "dash" | "remux") => void;
  ["file-name"]: (filename: string) => void;

  ["ffmpeg-start"]: (command: string, pid: number) => void;
  ["ffmpeg-progress"]: (progress: FfmpegProgress) => void;
  ["ffmpeg-stderr"]: (line: string) => void;
  ["ffmpeg-error"]: (error: string) => void;
  ["ffmpeg-end"]: () => void;
};

type ClientToServerEvents = {
  ["get-start-time"]: (fn: (time: number) => void) => void;
  ["subs"]: (fn: (subtitles: SocketSubtitle[]) => void) => void;
  ["update-start-time"]: (starttime: number) => void;
  ["change-audio-track"]: (track: number) => void;
  ["ready"]: () => void;
  ["session"]: (fn: (session: SessionData) => void) => void;

  ["stop-stream"]: () => void;
  ["analytics-data"]: (data: AnalyticsData) => void;
  ["analytics"]: (fn: (data: AnalyticsRow[]) => void) => void;
  ["lag"]: (fn: (time: number) => void) => void;
  ["reload"]: () => void;
  ["sync-clients"]: () => void;
  ["update-title"]: (title: string) => void;
  ["get-title"]: (fn: (title: string | null) => void) => void;
  ["set-strategy"]: (strategy: "dash" | "remux") => void;
  ["get-file-name"]: (fn: (filename: string | null) => void) => void;
  ["get-file-path"]: (fn: (filepath: string | null) => void) => void;

  ["stream-file"]: (filename: string, preset?: string) => void;
  ["stream-episode"]: (episode: object, preset?: string) => void;
  ["stream-movie"]: (movie: object, preset?: string) => void; // TODO: Movie type
};
