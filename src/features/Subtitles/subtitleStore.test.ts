import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MockSocket } from "@/test/mockSocket";
import { socket as realSocket } from "@/lib/socket";
import useSubtitleStore from "./subtitleStore";

vi.mock("@/lib/socket", async () => (await import("@/test/mockSocket")).socketModule());

const socket = realSocket as unknown as MockSocket;
// Captured now: mock call history is cleared between tests.
const askedOnLoad = socket.emit.mock.calls.some(([event, cb]) => event === "subs" && typeof cb === "function");
let created: string[];
let revoked: string[];

const sub = (srclang: string, label = srclang): SocketSubtitle => ({
  srclang,
  label,
  data: "WEBVTT",
  default: false,
});
const subtitles = () => useSubtitleStore.getState().subtitles;

beforeEach(() => {
  created = [];
  revoked = [];
  let n = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
    const url = `blob:test/${++n}`;
    created.push(url);
    return url;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => void revoked.push(url));
  useSubtitleStore.setState({ subtitles: [] });
});

describe("subtitle store", () => {
  it("asks the server for the current subtitles when it loads", () => {
    expect(askedOnLoad).toBe(true);
  });

  it("turns server subtitles into tracks, listing only English ones by default", () => {
    socket.serverEmit("subs", [sub("en", "English"), sub("fr", "French"), sub("en-GB")]);
    expect(subtitles()).toEqual([
      { src: created[0], lang: "en", label: "English", available: true, enabled: false },
      { src: created[1], lang: "fr", label: "French", available: false, enabled: false },
      { src: created[2], lang: "en-GB", label: "en-GB", available: true, enabled: false },
    ]);
  });

  it("replaces the list when the server sends it again, instead of duplicating it", () => {
    socket.serverEmit("subs", [sub("en"), sub("fr")]);
    socket.serverEmit("subs", [sub("en"), sub("fr")]);
    expect(subtitles()).toHaveLength(2);
    // The first list's blob URLs were freed.
    expect(revoked).toEqual(created.slice(0, 2));
  });

  it("adds a single uploaded subtitle to the list", () => {
    socket.serverEmit("subs", [sub("en")]);
    socket.serverEmit("sub", sub("en", "English (Floppy)"));
    expect(subtitles().map((s) => s.label)).toEqual(["en", "English (Floppy)"]);
  });

  it("clears everything, freeing the blob URLs, when the server says so", () => {
    socket.serverEmit("subs", [sub("en"), sub("fr")]);
    socket.serverEmit("clear-subs");
    expect(subtitles()).toEqual([]);
    expect(revoked).toEqual(created);
  });

  it("removes one track and frees only its URL", () => {
    socket.serverEmit("subs", [sub("en"), sub("fr")]);
    useSubtitleStore.getState().removeSubtitle(created[0]);
    expect(subtitles().map((s) => s.lang)).toEqual(["fr"]);
    expect(revoked).toEqual([created[0]]);
  });

  it("enables exactly one track at a time, or none", () => {
    socket.serverEmit("subs", [sub("en"), sub("fr")]);
    const { setEnabled } = useSubtitleStore.getState();

    setEnabled(created[1]);
    expect(subtitles().map((s) => s.enabled)).toEqual([false, true]);
    setEnabled(created[0]);
    expect(subtitles().map((s) => s.enabled)).toEqual([true, false]);
    setEnabled(null);
    expect(subtitles().map((s) => s.enabled)).toEqual([false, false]);
  });
});
