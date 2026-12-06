import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { socket as realSocket } from "@/lib/socket";
import type { MockSocket } from "@/test/mockSocket";
import useAuthStore from "@/features/Auth/authStore";
import AnalyticsTable from "./AnalyticsTable";

vi.mock("@/lib/socket", async () => (await import("@/test/mockSocket")).socketModule());

const socket = realSocket as unknown as MockSocket;

const viewer = {
  user: "Ominae",
  volume: 0.26,
  amplitude: 1,
  source: 1,
  strategy: "remux",
  time: 6526,
  subtitleTrack: " ",
  audioTrack: 0,
  fullscreen: false,
  syncing: false,
  paused: false,
  buffered: 0.5,
  loadTime: 2107,
  desync: 12,
  latency: 0.0673,
  timeDesync: 70,
  bandwidth: 137500,
  totalBytes: 16_934_000_000,
  version: "v1.1.0 · 42c3f49",
};

const serve = (rows: object[]) =>
  socket.emit.mockImplementation(((event: string, cb: (data: unknown) => void) => {
    if (event === "analytics") cb(rows);
  }) as never);

const rowFor = (name: string | RegExp) => screen.getByText(name).closest("tr")!;

beforeEach(() => {
  socket.emit.mockReset();
  useAuthStore.setState({ user: null });
});

describe("AnalyticsTable", () => {
  it("groups the data into a few columns", () => {
    serve([viewer]);
    render(<AnalyticsTable />);
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual([
      "User",
      "Status",
      "Time",
      "Sync",
      "Network",
      "Buffer",
      "Stream",
      "Audio",
      "Data",
      "Version",
    ]);

    const row = within(rowFor("Ominae"));
    expect(row.getByText("01:48:46")).toBeInTheDocument();
    expect(row.getByText("12 ms")).toBeInTheDocument();
    expect(row.getByText("clock 0.07 s")).toBeInTheDocument();
    expect(row.getByText("67.3 ms")).toBeInTheDocument();
    expect(row.getByText("1.1 Mbps")).toBeInTheDocument();
    expect(row.getByText("Hetzner")).toBeInTheDocument();
    expect(row.getByText("remux")).toBeInTheDocument();
    expect(row.getByText("26%")).toBeInTheDocument();
    expect(row.getByText("15.77 GB")).toBeInTheDocument();
    expect(row.getByText("load 2107 ms")).toBeInTheDocument();
    expect(row.getByLabelText("Playing")).toBeInTheDocument();
  });

  it("shows a dash for a broken desync, with the raw value on hover", () => {
    serve([{ ...viewer, desync: -6_653_979 }]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Ominae")).getByTitle("-6653979 ms")).toHaveTextContent("–");
  });

  it.each(["", "-"])("calls viewers named %j guests", (user) => {
    serve([{ ...viewer, user }]);
    render(<AnalyticsTable />);
    expect(screen.getByText("Guest")).toBeInTheDocument();
  });

  it("calls viewers without a name guests, and shows their IP", () => {
    serve([{ ...viewer, user: "", ip: "203.0.113.7" }]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Guest")).getByText("203.0.113.7")).toBeInTheDocument();
  });

  it("only mentions amplification and subtitles when they're in use", () => {
    serve([viewer, { ...viewer, user: "Loud", amplitude: 2.5, subtitleTrack: "English" }]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Ominae")).getByText("track 0")).toBeInTheDocument();
    const loud = within(rowFor("Loud"));
    expect(loud.getByText(/2\.5×/)).toBeInTheDocument();
    expect(loud.getByText("track 0 · subs English")).toBeInTheDocument();
  });

  it("gives columns the server adds their own column", () => {
    serve([{ ...viewer, region: "EU" }]);
    render(<AnalyticsTable />);
    expect(screen.getByRole("columnheader", { name: "region" })).toBeInTheDocument();
    expect(within(rowFor("Ominae")).getByText("EU")).toBeInTheDocument();
  });

  it("shows the version, and flags viewers behind the newest one", () => {
    serve([
      { ...viewer, version: "v1.2.0 · abc1234" },
      { ...viewer, user: "Stale", version: "v1.1.0 · 42c3f49" },
      { ...viewer, user: "Old", version: undefined },
    ]);
    render(<AnalyticsTable />);
    const current = within(rowFor("Ominae"));
    expect(current.getByText("v1.2.0")).not.toHaveClass("text-amber-300");
    expect(current.getByText("abc1234")).toBeInTheDocument();
    expect(within(rowFor("Stale")).getByText("v1.1.0")).toHaveClass("text-amber-300");
    expect(within(rowFor("Old")).getByTitle(/too old to report/)).toHaveTextContent("–");
  });

  it("highlights your own row", () => {
    useAuthStore.setState({ user: { name: "Ominae" } as never });
    serve([viewer, { ...viewer, user: "Other" }]);
    render(<AnalyticsTable />);
    expect(rowFor("Ominae")).toHaveClass("bg-white/10");
    expect(rowFor("Other")).not.toHaveClass("bg-white/10");
  });
});

describe("AnalyticsTable playback details", () => {
  it("shows the browser under the name", () => {
    serve([{ ...viewer, browser: "Edge 131 · Linux" }]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Ominae")).getByText("Edge 131 · Linux")).toBeInTheDocument();
  });

  it("only mentions stalls and dropped frames when there are some", () => {
    serve([
      { ...viewer, stalls: 0, droppedFrames: 0 },
      { ...viewer, user: "Choppy", stalls: 4, droppedFrames: 0.031 },
    ]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Ominae")).queryByText(/stall|dropped/)).toBeNull();
    expect(within(rowFor("Choppy")).getByText("4 stalls · 3.1% dropped")).toHaveClass("text-amber-300");
  });

  it("flags a viewer muted because the browser blocked sound", () => {
    serve([
      { ...viewer, muted: true, autoMuted: true },
      { ...viewer, user: "Quiet", muted: true, autoMuted: false },
    ]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Ominae")).getByLabelText(/haven't clicked/)).toHaveClass("text-amber-300");
    expect(within(rowFor("Quiet")).getByLabelText("Muted")).toHaveClass("text-white");
  });

  it("shows when the tab is in the background", () => {
    serve([{ ...viewer, hidden: true }]);
    render(<AnalyticsTable />);
    expect(within(rowFor("Ominae")).getByLabelText("Tab in the background")).toHaveClass("text-white");
  });
});
