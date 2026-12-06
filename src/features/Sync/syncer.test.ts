import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockSocket, type MockSocket } from "@/test/mockSocket";
import { createFakePlayer } from "@/test/player";
import SyncerPlugin from "./syncer";

type LagCallback = (serverTime: number) => void;
type Socket = ConstructorParameters<typeof SyncerPlugin>[1];

let socket: MockSocket;
let player: ReturnType<typeof createFakePlayer>;
let syncer: SyncerPlugin;
let perfNow: number;
/** Pings sent with socket.emit("lag", cb) and not yet answered, with both clocks at the time they were sent. */
let pings: { reply: LagCallback; sentAt: number; sentPerf: number }[];

const createSyncer = () => new SyncerPlugin(player, socket as unknown as Socket);

/** Answer the oldest ping: `rtt` ms after it was sent, with the server clock `offset` ms ahead of ours. */
const answerPing = (rtt: number, offset: number) => {
  const { reply, sentAt, sentPerf } = pings.shift()!;
  perfNow = sentPerf + rtt;
  // The server stamps its clock halfway through the round trip.
  reply(sentAt + rtt / 2 + offset);
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-01T20:00:00Z") });
  perfNow = 0;
  vi.spyOn(performance, "now").mockImplementation(() => perfNow);
  pings = [];
  socket = createMockSocket();
  socket.emit.mockImplementation((event: string, cb?: LagCallback) => {
    if (event === "lag" && cb) pings.push({ reply: cb, sentAt: Date.now(), sentPerf: perfNow });
  });
  player = createFakePlayer();
});

afterEach(() => syncer?.destroy());

describe("clock offset", () => {
  it("sends a burst of pings straight away when connected", () => {
    syncer = createSyncer();
    vi.advanceTimersByTime(1000);
    expect(pings).toHaveLength(5);
  });

  it("keeps pinging every 5 s", () => {
    syncer = createSyncer();
    vi.advanceTimersByTime(1000);
    pings = [];
    vi.advanceTimersByTime(15_000);
    expect(pings).toHaveLength(3);
  });

  it("doesn't ping while disconnected", () => {
    socket.connected = false;
    syncer = createSyncer();
    vi.advanceTimersByTime(20_000);
    expect(pings).toHaveLength(0);
  });

  it("sends a fresh burst on every reconnect", () => {
    syncer = createSyncer();
    vi.advanceTimersByTime(1000);
    pings = [];
    socket.serverEmit("connect");
    vi.advanceTimersByTime(1000);
    expect(pings).toHaveLength(5);
  });

  it("measures how far the server clock is ahead", () => {
    syncer = createSyncer();
    vi.advanceTimersByTime(1000);
    while (pings.length) answerPing(40, 2000);
    expect(syncer.timeDesync).toBeCloseTo(2000);
  });

  it("trusts the fastest round trips, which are skewed least", () => {
    syncer = createSyncer();
    vi.advanceTimersByTime(1000);
    // Two slow pings whose estimate is off by 500 ms, three fast ones that are right.
    answerPing(900, 2500);
    answerPing(800, 2500);
    answerPing(20, 1000);
    answerPing(25, 1000);
    answerPing(30, 1000);
    expect(syncer.timeDesync).toBeCloseTo(1000);
  });

  it("reports the average one-way latency", () => {
    syncer = createSyncer();
    expect(syncer.offset).toBe(0);
    vi.advanceTimersByTime(1000);
    answerPing(40, 0);
    answerPing(60, 0);
    expect(syncer.offset).toBeCloseTo(25);
  });
});

describe("desync", () => {
  it("is 0 while the player isn't ready", () => {
    player = createFakePlayer({ isReady: vi.fn(() => false) });
    syncer = createSyncer();
    syncer.starttime = Date.now() - 60_000;
    expect(syncer.desync).toBe(0);
  });

  it("is how far playback is from where the stream should be, in ms", () => {
    syncer = createSyncer();
    syncer.starttime = Date.now() - 60_000; // the stream started a minute ago
    vi.mocked(player.time).mockReturnValue(58.5); // we're at 58.5 s
    expect(syncer.expectedTime).toBe(60_000);
    expect(syncer.desync).toBe(-1500);
    expect(syncer.absDesync).toBe(1500);
  });

  it("uses the server's clock, not ours", () => {
    syncer = createSyncer();
    syncer.timeDesync = 3000; // the server clock is 3 s ahead
    syncer.starttime = Date.now() - 60_000;
    expect(syncer.expectedTime).toBe(63_000);
  });
});

describe("catching up", () => {
  beforeEach(() => {
    syncer = createSyncer();
    syncer.starttime = Date.now() - 60_000;
  });

  it("speeds up when behind, just enough to catch up over the sync duration", () => {
    vi.mocked(player.time).mockReturnValue(59); // 1 s behind
    syncer.startSync(10_000);
    expect(syncer.syncing).toBe(true);
    expect(player.setPlaybackRate).toHaveBeenLastCalledWith(1.1);
  });

  it("slows down when ahead", () => {
    vi.mocked(player.time).mockReturnValue(60.5); // 0.5 s ahead
    syncer.startSync(5000);
    expect(player.setPlaybackRate).toHaveBeenLastCalledWith(0.9);
  });

  it("goes back to normal speed once the sync time is up", () => {
    vi.mocked(player.time).mockReturnValue(59);
    syncer.startSync(10_000);
    vi.advanceTimersByTime(10_000);
    expect(syncer.syncing).toBe(false);
    expect(player.setPlaybackRate).toHaveBeenLastCalledWith(1);
  });

  it("restarts a sync when the server asks everyone to sync", () => {
    vi.mocked(player.time).mockReturnValue(59);
    socket.serverEmit("start-sync");
    expect(syncer.syncing).toBe(true);
  });
});

describe("seekToLive", () => {
  beforeEach(() => {
    syncer = createSyncer();
    syncer.starttime = Date.now() - 60_000;
  });

  it("seeks to where the stream should be, in seconds", () => {
    syncer.seekToLive();
    expect(player.seek).toHaveBeenCalledWith(60);
  });

  it("ignores repeat requests within 5 s, unless forced", () => {
    syncer.seekToLive();
    syncer.seekToLive();
    expect(player.seek).toHaveBeenCalledTimes(1);
    syncer.seekToLive(true);
    expect(player.seek).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(5000);
    syncer.seekToLive();
    expect(player.seek).toHaveBeenCalledTimes(3);
  });

  it("stops an ongoing speed-up", () => {
    vi.mocked(player.time).mockReturnValue(59);
    syncer.startSync();
    syncer.seekToLive(true);
    expect(syncer.syncing).toBe(false);
    expect(player.setPlaybackRate).toHaveBeenLastCalledWith(1);
  });
});

describe("destroy", () => {
  it("stops pinging and stops listening to the server", () => {
    syncer = createSyncer();
    syncer.destroy();
    vi.advanceTimersByTime(60_000);
    expect(pings).toHaveLength(0);
    expect(socket.listenerCount("start-sync")).toBe(0);
    expect(socket.listenerCount("connect")).toBe(0);
  });
});
