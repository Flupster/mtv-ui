import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectContentBox, findContentBox, fitTransform, mergeBoxes, type Box } from "./letterbox";

/** An RGBA frame filled with near-black (16), with the given box painted mid-grey. */
const frame = (width: number, height: number, box?: Box, fill = 128) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = box && x >= box.left && x < box.right && y >= box.top && y < box.bottom;
      const v = inside ? fill : 16;
      data.set([v, v, v, 255], (y * width + x) * 4);
    }
  }
  return data;
};

const setPixel = (data: Uint8ClampedArray, width: number, x: number, y: number, v: number) =>
  data.set([v, v, v, 255], (y * width + x) * 4);

describe("findContentBox", () => {
  it("returns the whole frame when there are no bars", () => {
    expect(findContentBox(frame(64, 36, { left: 0, top: 0, right: 64, bottom: 36 }), 64, 36)).toEqual({
      left: 0,
      top: 0,
      right: 64,
      bottom: 36,
    });
  });

  it("finds letterbox bars", () => {
    const box = { left: 0, top: 5, right: 64, bottom: 31 };
    expect(findContentBox(frame(64, 36, box), 64, 36)).toEqual(box);
  });

  it("finds pillarbox bars", () => {
    const box = { left: 8, top: 0, right: 56, bottom: 36 };
    expect(findContentBox(frame(64, 36, box), 64, 36)).toEqual(box);
  });

  it("finds bars on all sides", () => {
    const box = { left: 6, top: 4, right: 58, bottom: 32 };
    expect(findContentBox(frame(64, 36, box), 64, 36)).toEqual(box);
  });

  it("uses the thinner bar on both sides, so a dark side of the shot isn't cropped off", () => {
    // Bars are 4px top and bottom, but the right 20 columns of the picture are dark.
    const data = frame(64, 36, { left: 0, top: 4, right: 44, bottom: 32 });
    expect(findContentBox(data, 64, 36)).toEqual({ left: 0, top: 4, right: 64, bottom: 32 });
  });

  it("does not treat a saturated dark red picture as black", () => {
    const data = frame(64, 36, { left: 0, top: 4, right: 64, bottom: 32 }, 0);
    for (let y = 4; y < 32; y++) for (let x = 0; x < 64; x++) data.set([110, 0, 0, 255], (y * 64 + x) * 4);
    expect(findContentBox(data, 64, 36)).toEqual({ left: 0, top: 4, right: 64, bottom: 32 });
  });

  it("ignores compression noise and a stray bright pixel in the bars", () => {
    const box = { left: 0, top: 6, right: 100, bottom: 30 };
    const data = frame(100, 36, box);
    for (let x = 0; x < 100; x += 3) setPixel(data, 100, x, 1, 30);
    setPixel(data, 100, 50, 2, 255);
    expect(findContentBox(data, 100, 36)).toEqual(box);
  });

  it("returns null for an all-black frame", () => {
    expect(findContentBox(frame(64, 36), 64, 36)).toBeNull();
  });

  it("returns null when the picture is implausibly small", () => {
    expect(findContentBox(frame(64, 36, { left: 30, top: 0, right: 34, bottom: 36 }), 64, 36)).toBeNull();
  });
});

describe("mergeBoxes", () => {
  it("returns the union and skips failed samples", () => {
    expect(
      mergeBoxes([{ left: 5, top: 10, right: 50, bottom: 30 }, null, { left: 2, top: 12, right: 60, bottom: 28 }]),
    ).toEqual({ left: 2, top: 10, right: 60, bottom: 30 });
  });

  it("returns null when every sample failed", () => {
    expect(mergeBoxes([null, null])).toBeNull();
  });
});

describe("fitTransform", () => {
  // 2.39:1 picture letterboxed in a 1920x1080 frame.
  const scope = { left: 0, top: 138, right: 1920, bottom: 942 };

  it("leaves a full-frame picture alone", () => {
    expect(fitTransform({ left: 0, top: 0, right: 1920, bottom: 1080 }, 1920, 1080, 1920, 1080)).toMatchObject({
      scale: 1,
      tx: 0,
      ty: 0,
    });
  });

  it("leaves a letterboxed movie alone on a 16:9 screen, since it already fills the width", () => {
    expect(fitTransform(scope, 1920, 1080, 1920, 1080).scale).toBe(1);
  });

  it("zooms a letterboxed movie to fill an ultrawide screen", () => {
    const { scale, ratio } = fitTransform(scope, 1920, 1080, 3440, 1440);
    expect(scale).toBeCloseTo(1440 / (804 * (1440 / 1080)), 3);
    expect(ratio).toBeCloseTo(2.39, 2);
  });

  it("zooms a windowboxed picture until it touches the screen edges", () => {
    const box = { left: 240, top: 135, right: 1680, bottom: 945 }; // 16:9 at 75%
    expect(fitTransform(box, 1920, 1080, 1920, 1080).scale).toBeCloseTo(4 / 3, 5);
  });

  it("moves an off-centre picture back to the middle", () => {
    // Picture shifted 100px right of centre, on a screen at half the video's size.
    const box = { left: 340, top: 135, right: 1780, bottom: 945 };
    const { scale, tx, ty } = fitTransform(box, 1920, 1080, 960, 540);
    expect(tx).toBeCloseTo(-100 * 0.5 * scale, 1);
    expect(ty).toBe(0);
  });
});

describe("detectContentBox", () => {
  const W = 64;
  const H = 36;

  /** A playing video whose canvas reads return the given frames in order (the last one repeats). */
  const setup = (frames: Uint8ClampedArray[]) => {
    let n = 0;
    const ctx = {
      drawImage: vi.fn(),
      getImageData: () => ({ data: frames[Math.min(n++, frames.length - 1)] }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
    return { readyState: 4, videoWidth: W, videoHeight: H } as HTMLVideoElement;
  };

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reports the first frame's box immediately, then only when a later frame shows more picture", async () => {
    const dark = frame(W, H, { left: 20, top: 8, right: 44, bottom: 28 });
    const full = frame(W, H, { left: 0, top: 4, right: 64, bottom: 32 });
    const onBox = vi.fn();

    const done = detectContentBox(setup([dark, dark, full, dark]), onBox);
    expect(onBox).toHaveBeenCalledTimes(1);
    expect(onBox).toHaveBeenLastCalledWith({ left: 20, top: 8, right: 44, bottom: 28 });

    await vi.runAllTimersAsync();
    expect(await done).toEqual({ left: 0, top: 4, right: 64, bottom: 32 });
    expect(onBox).toHaveBeenCalledTimes(2);
  });

  it("stops sampling once cancelled", async () => {
    const video = setup([frame(W, H, { left: 20, top: 8, right: 44, bottom: 28 })]);
    let stop = false;
    const done = detectContentBox(
      video,
      () => {},
      () => stop,
    );
    stop = true;
    await vi.runAllTimersAsync();
    await done;
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(1);
    expect(vi.mocked(HTMLCanvasElement.prototype.getContext).mock.results[0].value.drawImage).toHaveBeenCalledTimes(1);
  });

  it("returns null without sampling when the video isn't playing yet", async () => {
    const onBox = vi.fn();
    const video = { readyState: 0, videoWidth: 0, videoHeight: 0 } as HTMLVideoElement;
    expect(await detectContentBox(video, onBox)).toBeNull();
    expect(onBox).not.toHaveBeenCalled();
  });
});
