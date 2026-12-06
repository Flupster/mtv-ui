import { act, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakePlayer, renderWithPlayer } from "@/test/player";
import usePlayerStore from "@/features/Player/playerStore";
import useSubtitleStore from "./subtitleStore";
import SubtitleDisplay from "./SubtitleDisplay";

vi.mock("@/lib/socket", async () => (await import("@/test/mockSocket")).socketModule());

const SRC = "blob:test/english";

/**
 * A cue as the browser would give it. `html` is what the browser's WebVTT parser builds for
 * getCueAsHTML(): only formatting tags become elements, so anything else in the text stays text.
 */
const cue = (text: string, html?: (doc: Document) => Node) =>
  ({
    text,
    getCueAsHTML: () => {
      const fragment = document.createDocumentFragment();
      fragment.append(html ? html(document) : document.createTextNode(text));
      return fragment;
    },
  }) as unknown as VTTCue;

/** A hidden text track whose active cues the test controls. */
const fakeTrack = () => {
  const track = Object.assign(new EventTarget(), { id: SRC, activeCues: [] as VTTCue[] });
  const show = (...cues: VTTCue[]) =>
    act(() => {
      track.activeCues = cues;
      track.dispatchEvent(new Event("cuechange"));
    });
  return { track, show };
};

const setup = () => {
  const { track, show } = fakeTrack();
  const player = createFakePlayer({
    getVideoElement: vi.fn(() => ({ textTracks: [track] })),
  });
  useSubtitleStore.setState({
    subtitles: [{ src: SRC, lang: "en", label: "English", available: true, enabled: true }],
  });
  const view = renderWithPlayer(<SubtitleDisplay />, { player });
  // The positioning wrapper, then the element holding the cue text.
  const text = () => view.container.firstElementChild!.firstElementChild as HTMLElement;
  return { show, text };
};

beforeEach(() => {
  usePlayerStore.setState({ subtitleSize: 38, subtitlePosition: 40 });
});

describe("SubtitleDisplay", () => {
  it("shows the active cue's text", () => {
    const { show } = setup();
    show(cue("Hello there"));
    expect(screen.getByText("Hello there")).toBeInTheDocument();
  });

  it("never inserts the cue text as HTML", () => {
    const { show, text } = setup();
    const attack = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    show(cue(attack));
    expect(text().querySelector("img, script")).toBeNull();
    expect(text().textContent).toBe(attack);
  });

  it("keeps the formatting the browser parsed (italics)", () => {
    const { show, text } = setup();
    show(
      cue("<i>General</i> Kenobi", (doc) => {
        const span = doc.createElement("span");
        const i = doc.createElement("i");
        i.textContent = "General";
        span.append(i, " Kenobi");
        return span;
      }),
    );
    expect(text().querySelector("i")).toHaveTextContent("General");
    expect(text()).toHaveTextContent("General Kenobi");
  });

  it("shows overlapping cues one under the other", () => {
    const { show, text } = setup();
    show(cue("First speaker"), cue("Second speaker"));
    expect(text()).toHaveTextContent("First speakerSecond speaker");
    expect(text().querySelectorAll("br")).toHaveLength(1);
  });

  it("clears when the cue ends", () => {
    const { show, text } = setup();
    show(cue("Hello there"));
    show();
    expect(text()).toBeEmptyDOMElement();
  });

  it("clears when subtitles are switched off", () => {
    const { show, text } = setup();
    show(cue("Hello there"));
    act(() => useSubtitleStore.getState().setEnabled(null));
    expect(text()).toBeEmptyDOMElement();
  });

  it("changes the text size with + and -", () => {
    const { text } = setup();
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "+" })));
    expect(text()).toHaveStyle({ fontSize: "40px" });
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "-" })));
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "-" })));
    expect(text()).toHaveStyle({ fontSize: "36px" });
  });
});
