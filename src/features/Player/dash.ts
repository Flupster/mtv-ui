import type { MediaPlayerClass } from "dashjs";
import { logger } from "@/lib/log";

const log = logger("player");

export const videoSettings = {
  streaming: {
    buffer: {
      bufferToKeep: 5,
      bufferTimeDefault: 20,
      bufferTimeAtTopQuality: 20,
      bufferTimeAtTopQualityLongForm: 20,
    },
    delay: {
      liveDelay: 10,
      useSuggestedPresentationDelay: false,
    },
    liveCatchup: {
      enabled: false,
    },
  },
};

type ResponseInterceptor = Parameters<MediaPlayerClass["addResponseInterceptor"]>[0];

/*
 * The server's ffmpeg writes a live ("dynamic") manifest while it transcodes. We rewrite every
 * manifest response so dash.js plays it like a file instead, and our own Syncer keeps everyone in
 * step:
 * - type="static": seek anywhere, no live-latency controller fighting the Syncer. dash.js still
 *   re-fetches the manifest every minimumUpdatePeriod, so newly written segments keep appearing.
 * - A static manifest must have a duration, and dash.js 5.3 refuses to play one without
 *   (error 31, "Must have @mediaPresentationDuration..."). While transcoding the length is
 *   unknown, so give it a placeholder well over a day: Duration.tsx treats anything ≥ 24h as
 *   "unknown" and shows ffmpeg's progress instead. A finished manifest keeps its real duration.
 * - availabilityTimeOffset="INF": only read for dynamic manifests, so unused since the switch to
 *   static. Kept in case the static rewrite is ever dropped.
 * - codecs="hev1": browsers reject a bare HEVC codec string; give them a full one (Main 10, level 5.0).
 */
const UNKNOWN_DURATION = "P7D";

export const interceptor: ResponseInterceptor = (r) => {
  if (r.request.url.endsWith(".mpd") && r.data) {
    let mpd: string = r.data;
    mpd = mpd.replace('type="dynamic"', 'type="static"');
    if (!mpd.includes("mediaPresentationDuration=")) {
      mpd = mpd.replace("<MPD ", `<MPD mediaPresentationDuration="${UNKNOWN_DURATION}" `);
    }
    mpd = mpd
      .replace(/(<SegmentTemplate[^>]*)/, '$1 availabilityTimeOffset="INF"')
      .replace('codecs="hev1"', 'codecs="hev1.2.1.L150"');
    r.data = mpd;

    log.debug("Manifest patched: static, placeholder duration, availabilityTimeOffset INF, full hev1 codec");
  }
  return Promise.resolve(r);
};
