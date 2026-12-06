import { describe, expect, it } from "vitest";
import { interceptor } from "./dash";

type Response = Parameters<typeof interceptor>[0];

const intercept = async (url: string, data: string) =>
  ((await interceptor({ request: { url }, data } as unknown as Response)) as { data: string }).data;

const LIVE_MPD = `<?xml version="1.0"?>
<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="dynamic" minimumUpdatePeriod="PT2S">
  <Period id="0">
    <AdaptationSet mimeType="video/mp4">
      <Representation id="0" codecs="hev1">
        <SegmentTemplate media="chunk-$Number$.m4s" initialization="init-stream0.m4s" />
      </Representation>
    </AdaptationSet>
  </Period>
</MPD>`;

describe("manifest interceptor", () => {
  it("turns a live (dynamic) manifest into a static one", async () => {
    const mpd = await intercept("https://minusten.tv/dash/stream.mpd", LIVE_MPD);
    expect(mpd).toContain('type="static"');
    expect(mpd).not.toContain('type="dynamic"');
  });

  it("gives a manifest without a duration the long placeholder duration", async () => {
    const mpd = await intercept("https://minusten.tv/dash/stream.mpd", LIVE_MPD);
    expect(mpd).toContain('mediaPresentationDuration="P7D"');
  });

  it("keeps the real duration of a finished manifest", async () => {
    const finished = LIVE_MPD.replace("<MPD ", '<MPD mediaPresentationDuration="PT1H30M0S" ');
    const mpd = await intercept("https://minusten.tv/dash/stream.mpd", finished);
    expect(mpd).toContain('mediaPresentationDuration="PT1H30M0S"');
    expect(mpd).not.toContain("P7D");
  });

  it("replaces the bare HEVC codec string with a full one", async () => {
    const mpd = await intercept("https://minusten.tv/dash/stream.mpd", LIVE_MPD);
    expect(mpd).toContain('codecs="hev1.2.1.L150"');
  });

  it("marks segments as available straight away", async () => {
    const mpd = await intercept("https://minusten.tv/dash/stream.mpd", LIVE_MPD);
    expect(mpd).toMatch(/<SegmentTemplate[^>]*availabilityTimeOffset="INF"/);
  });

  it("leaves anything that isn't a manifest alone", async () => {
    const data = 'not a manifest, type="dynamic"';
    expect(await intercept("https://minusten.tv/dash/chunk-1.m4s", data)).toBe(data);
  });
});
