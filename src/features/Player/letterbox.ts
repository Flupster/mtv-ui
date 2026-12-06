/**
 * Black-bar (letterbox / pillarbox) detection for the auto-fit zoom.
 * The pure functions work on RGBA pixel data so they can be unit tested; detectContentBox samples the live video.
 */

/** The picture inside the black bars, in pixels of the analysed frame. right/bottom are exclusive. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** Average brightness at or below this counts as black (bars decode to ~0, plus compression noise). */
const BLACK_MEAN = 24;
/** A pixel brighter than this counts as picture. */
const BRIGHT_PIXEL = 40;
/** A line with more than this share of bright pixels is picture, even if its average is dark. */
const BRIGHT_SHARE = 0.02;
/** Boxes smaller than this share of the frame (either side) are treated as failed detection. */
const MIN_SIDE = 0.25;

// The brightest channel, not luma: luma rates saturated reds and blues as near black.
const brightness = (data: Uint8ClampedArray, i: number) => Math.max(data[i], data[i + 1], data[i + 2]);

/** Whether the run of `count` pixels starting at pixel `start`, `stride` pixels apart, is black bar. */
const isBlack = (data: Uint8ClampedArray, start: number, stride: number, count: number) => {
  let sum = 0;
  let bright = 0;
  for (let n = 0, p = start; n < count; n++, p += stride) {
    const y = brightness(data, p * 4);
    sum += y;
    if (y > BRIGHT_PIXEL) bright++;
  }
  return sum / count <= BLACK_MEAN && bright <= count * BRIGHT_SHARE;
};

/**
 * Finds the picture inside any black bars, or null if the frame is (nearly) all black.
 * Bars are taken to be symmetric: each axis uses the thinner of its two bars on both sides,
 * so a dark half of a shot (night sky, a shadow) isn't mistaken for a bar.
 */
export const findContentBox = (data: Uint8ClampedArray, width: number, height: number): Box | null => {
  const row = (y: number) => isBlack(data, y * width, 1, width);
  const col = (x: number) => isBlack(data, x, width, height);

  let top = 0;
  while (top < height && row(top)) top++;
  if (top === height) return null;
  let bottom = height;
  while (bottom > top && row(bottom - 1)) bottom--;
  let left = 0;
  while (left < width && col(left)) left++;
  let right = width;
  while (right > left && col(right - 1)) right--;

  const barY = Math.min(top, height - bottom);
  const barX = Math.min(left, width - right);
  const box = { left: barX, top: barY, right: width - barX, bottom: height - barY };

  if (box.right - box.left < width * MIN_SIDE || box.bottom - box.top < height * MIN_SIDE) return null;
  return box;
};

/** The union of several boxes. Dark scenes can only shrink a box, so the largest extent is the most reliable. */
export const mergeBoxes = (boxes: (Box | null)[]): Box | null =>
  boxes.reduce<Box | null>((acc, box) => {
    if (!box) return acc;
    if (!acc) return { ...box };
    return {
      left: Math.min(acc.left, box.left),
      top: Math.min(acc.top, box.top),
      right: Math.max(acc.right, box.right),
      bottom: Math.max(acc.bottom, box.bottom),
    };
  }, null);

/**
 * The zoom and offset that make the box fill the screen without cropping or stretching it.
 * The video is drawn with object-contain into a screenW x screenH element, scaled around its centre.
 * box is in videoW x videoH pixels.
 */
export const fitTransform = (box: Box, videoW: number, videoH: number, screenW: number, screenH: number) => {
  const contain = Math.min(screenW / videoW, screenH / videoH);
  const boxW = box.right - box.left;
  const boxH = box.bottom - box.top;

  let scale = Math.min(screenW / (boxW * contain), screenH / (boxH * contain));
  if (Math.abs(scale - 1) < 0.01) scale = 1;

  const offsetX = (box.left + box.right) / 2 - videoW / 2;
  const offsetY = (box.top + box.bottom) / 2 - videoH / 2;
  const round = (n: number) => Math.round(n * 10) / 10 || 0;

  return {
    scale,
    tx: round(-offsetX * contain * scale),
    ty: round(-offsetY * contain * scale),
    ratio: boxW / boxH,
  };
};

const SAMPLES = 6;
const SAMPLE_GAP_MS = 500;
const MAX_WIDTH = 640;

let canvas: HTMLCanvasElement | undefined;

/**
 * Samples a few frames of the playing video, calling onBox with the picture box (in video pixels)
 * straight away and again whenever a later frame shows more of the picture.
 * Stops early if shouldStop returns true. Returns the final box, or null if the video isn't playing
 * or no edges could be found.
 */
export const detectContentBox = async (
  video: HTMLVideoElement,
  onBox: (box: Box) => void,
  shouldStop: () => boolean = () => false,
): Promise<Box | null> => {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;

  const factor = Math.min(1, MAX_WIDTH / video.videoWidth);
  const width = Math.round(video.videoWidth * factor);
  const height = Math.round(video.videoHeight * factor);

  canvas ??= document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  let box: Box | null = null;
  for (let i = 0; i < SAMPLES; i++) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, SAMPLE_GAP_MS));
    if (shouldStop()) break;

    ctx.drawImage(video, 0, 0, width, height);
    const merged = mergeBoxes([box, findContentBox(ctx.getImageData(0, 0, width, height).data, width, height)]);
    if (merged && !sameBox(merged, box)) {
      box = merged;
      onBox(toVideoPixels(box, factor));
    }
  }

  return box && toVideoPixels(box, factor);
};

const sameBox = (a: Box, b: Box | null) =>
  !!b && a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom;

const toVideoPixels = (box: Box, factor: number): Box => ({
  left: box.left / factor,
  top: box.top / factor,
  right: box.right / factor,
  bottom: box.bottom / factor,
});
