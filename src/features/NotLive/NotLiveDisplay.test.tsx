import { act, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithPlayer } from "@/test/player";
import NotLiveDisplay from "./NotLiveDisplay";

vi.mock("./Screens/MovieSuggestions/MovieSuggestor", () => ({
  default: () => <p>movie suggestions</p>,
}));

const screenShown = () => screen.queryByText("movie suggestions");
const layer = () => screenShown()?.parentElement;

beforeEach(() => {
  vi.useFakeTimers();
});

describe("NotLiveDisplay", () => {
  it("shows the not-live screen while nothing is live", () => {
    renderWithPlayer(<NotLiveDisplay />, { live: false });
    expect(screenShown()).toBeInTheDocument();
    expect(layer()).toHaveStyle({ opacity: "1" });
  });

  it("fades out over 3 s once live, then goes away", () => {
    const view = renderWithPlayer(<NotLiveDisplay />, { live: false });
    view.setLive(true);
    expect(layer()).toHaveStyle({ opacity: "0" });
    expect(screenShown()).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(3000));
    expect(screenShown()).toBeNull();
  });

  it("comes back when the stream ends, and fades again next time", () => {
    const view = renderWithPlayer(<NotLiveDisplay />, { live: false });
    view.setLive(true);
    act(() => vi.advanceTimersByTime(3000));

    view.setLive(false);
    expect(screenShown()).toBeInTheDocument();
    expect(layer()).toHaveStyle({ opacity: "1" });

    view.setLive(true);
    expect(screenShown()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3000));
    expect(screenShown()).toBeNull();
  });

  it("stays if the stream drops before the fade finishes", () => {
    const view = renderWithPlayer(<NotLiveDisplay />, { live: false });
    view.setLive(true);
    act(() => vi.advanceTimersByTime(1000));
    view.setLive(false);
    act(() => vi.advanceTimersByTime(5000));
    expect(screenShown()).toBeInTheDocument();
  });
});
