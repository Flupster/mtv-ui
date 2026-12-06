import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAudioStore } from "@/features/Player/audioStore";
import UnmuteHint from "./UnmuteHint";

const hint = () => screen.queryByRole("status");

beforeEach(() => {
  vi.useFakeTimers();
  useAudioStore.setState({ autoMuted: false });
});

describe("UnmuteHint", () => {
  it("shows nothing unless we had to start muted", () => {
    render(<UnmuteHint />);
    act(() => vi.advanceTimersByTime(100));
    expect(hint()).toBeNull();
  });

  it("shows for 3 s, fades, then goes away", () => {
    render(<UnmuteHint />);
    act(() => useAudioStore.setState({ autoMuted: true }));
    act(() => vi.advanceTimersByTime(0));
    expect(hint()).toHaveTextContent("Click anywhere to unmute audio");
    expect(hint()).toHaveClass("opacity-100");

    act(() => vi.advanceTimersByTime(3000));
    expect(hint()).toHaveClass("opacity-0");

    act(() => vi.advanceTimersByTime(500));
    expect(hint()).toBeNull();
  });

  it("disappears straight away once unmuted", () => {
    render(<UnmuteHint />);
    act(() => useAudioStore.setState({ autoMuted: true }));
    act(() => vi.advanceTimersByTime(0));
    act(() => useAudioStore.setState({ autoMuted: false }));
    expect(hint()).toBeNull();
  });
});
