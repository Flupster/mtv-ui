import { describe, expect, it } from "vitest";
import { convertSrtToVtt, countCues } from "./srt";

const SRT = `1
00:00:01,500 --> 00:00:04,000
Hello there

2
00:01:02,250 --> 00:01:05,000
{i}General{/i} Kenobi
`;

describe("convertSrtToVtt", () => {
  it("adds the WebVTT header", () => {
    expect(convertSrtToVtt(SRT).startsWith("WEBVTT FILE\r\n\r\n")).toBe(true);
  });

  it("uses dots instead of commas in timestamps", () => {
    const vtt = convertSrtToVtt(SRT);
    expect(vtt).toContain("00:00:01.500 --> 00:00:04.000");
    expect(vtt).toContain("00:01:02.250 --> 00:01:05.000");
    expect(vtt).not.toMatch(/\d\d:\d\d:\d\d,\d\d\d/);
  });

  it("turns {i}...{/i} into <i>...</i>", () => {
    expect(convertSrtToVtt(SRT)).toContain("<i>General</i> Kenobi");
  });

  it("turns ASS-style {\\b1} into <b>", () => {
    expect(convertSrtToVtt("{\\b1}Loud")).toContain("<b>Loud");
  });

  it("keeps the text of every cue", () => {
    const vtt = convertSrtToVtt(SRT);
    expect(vtt).toContain("Hello there");
    expect(countCues(vtt)).toBe(2);
  });
});

describe("countCues", () => {
  it("counts timing lines", () => {
    expect(countCues("WEBVTT\n\n00:00.000 --> 00:01.000\nA\n\n00:02.000 --> 00:03.000\nB")).toBe(2);
  });

  it("is 0 for an empty file", () => {
    expect(countCues("WEBVTT")).toBe(0);
  });
});
