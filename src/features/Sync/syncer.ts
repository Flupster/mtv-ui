import { MediaPlayerClass } from "dashjs";
import { Socket } from "socket.io-client";
import { logger } from "@/lib/log";

const log = logger("sync");

/** One ping to the server: how long the round trip took, and what it says about the clock difference. */
type ClockSample = { rtt: number; clockOffset: number };

// Clock pings: one every 5 s, plus a quick burst on (re)connect so the first jump to live
// already has a good estimate. Keep about the last minute of samples.
const PING_INTERVAL_MS = 5000;
const BURST_PINGS = 5;
const BURST_GAP_MS = 200;
const MAX_SAMPLES = 16;
// Average the clock estimates of this many lowest-round-trip samples.
const BEST_OF = 3;

class SyncerPlugin {
  player: MediaPlayerClass;
  socket: Socket<ServerToClientEvents, ClientToServerEvents>;
  samples: ClockSample[];
  /** Server clock minus our clock, in ms (best current estimate). */
  timeDesync: number;
  lastSeekToLive: number;
  starttime: number;
  syncing: boolean;
  syncTimeout: ReturnType<typeof setTimeout> | null;
  private pingInterval: ReturnType<typeof setInterval>;
  private burstTimeouts: ReturnType<typeof setTimeout>[] = [];

  constructor(player: MediaPlayerClass, socket: Socket<ServerToClientEvents, ClientToServerEvents>) {
    this.player = player;
    this.socket = socket;

    this.samples = [];
    this.timeDesync = 0;
    this.lastSeekToLive = 0;
    this.starttime = -1;
    this.syncing = false;
    this.syncTimeout = null;

    // new sync request received from server
    this.socket.on("start-sync", this.onStartSync);

    // Measure the clock difference: a burst now (if connected) and after every (re)connect, then steadily.
    if (this.socket.connected) this.pingBurst();
    this.socket.on("connect", this.pingBurst);
    this.pingInterval = setInterval(() => this.updateOffset(), PING_INTERVAL_MS);

    log.debug("Syncer attached");
  }

  /** Stop every timer and listener this syncer started. */
  destroy() {
    this.stopSync();
    clearInterval(this.pingInterval);
    this.burstTimeouts.forEach(clearTimeout);
    this.socket.off("start-sync", this.onStartSync);
    this.socket.off("connect", this.pingBurst);
    log.debug("Syncer detached");
  }

  private onStartSync = () => {
    log.info("Server asked everyone to resync");
    this.stopSync();
    this.startSync();
  };

  /** Several pings in quick succession, for a good estimate fast. */
  private pingBurst = () => {
    this.burstTimeouts.forEach(clearTimeout);
    this.burstTimeouts = Array.from({ length: BURST_PINGS }, (_, i) =>
      setTimeout(() => this.updateOffset(), i * BURST_GAP_MS),
    );
  };

  /**
   * Ping the server for its clock (NTP-style). The server stamps its time somewhere during the round
   * trip; assuming the middle, its clock is ahead of ours by serverTime - (sentAt + rtt / 2).
   *
   * Any delay on a ping (network, either side's event loop) lengthens its round trip and skews its
   * estimate, so the estimate comes from the lowest-round-trip samples only, averaged to smooth out
   * millisecond rounding.
   */
  updateOffset() {
    // A ping queued while disconnected would be sent late and measure the wait, not the network.
    if (!this.socket.connected) return;

    const sentAt = Date.now(); // wall clock: what the server's time is compared against
    const sent = performance.now(); // monotonic: the round trip can't be skewed by a system clock adjustment
    this.socket.emit("lag", (serverTime) => {
      const rtt = performance.now() - sent;
      this.samples.push({ rtt, clockOffset: serverTime - (sentAt + rtt / 2) });
      if (this.samples.length > MAX_SAMPLES) this.samples.shift();

      const best = [...this.samples].sort((a, b) => a.rtt - b.rtt).slice(0, BEST_OF);
      this.timeDesync = best.reduce((sum, s) => sum + s.clockOffset, 0) / best.length;
    });
  }

  seekToLive(force = false) {
    if (!force && Date.now() - this.lastSeekToLive < 5000) {
      return;
    }

    const livetime = this.expectedTime;
    this.player.seek(livetime / 1000);
    this.lastSeekToLive = Date.now();
    this.stopSync();
  }

  stopSync() {
    if (!this.syncing) {
      return;
    }

    this.player.setPlaybackRate(1);
    this.syncing = false;

    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }

    log.info("Caught up", { desync: Math.round(this.desync) });
  }

  /** Speed up or slow down so the desync is gone after `duration` ms. */
  startSync(duration: number = 10000) {
    this.syncing = true;

    const intensity = this.absDesync / duration;
    const rate = this.desync < 0 ? 1 + intensity : 1 - intensity;
    this.player.setPlaybackRate(rate);
    this.syncTimeout = setTimeout(() => this.stopSync(), duration);

    log.info("Catching up", {
      desync: Math.round(this.desync),
      rate: +rate.toFixed(3),
      over: `${duration / 1000} s`,
    });
  }

  get absDesync() {
    return Math.abs(this.desync);
  }

  get desync() {
    if (!this.player.isReady()) return 0;
    const actualtime = this.player.time() * 1000;
    return actualtime - this.expectedTime;
  }

  get expectedTime() {
    // Where the stream is right now, by the server's clock.
    return Date.now() + this.timeDesync - this.starttime;
  }

  /** Average one-way latency to the server, in ms. Shown in analytics; not part of the timing maths. */
  get offset() {
    return this.samples.reduce((sum, s) => sum + s.rtt, 0) / this.samples.length / 2 || 0;
  }
}

export default SyncerPlugin;
