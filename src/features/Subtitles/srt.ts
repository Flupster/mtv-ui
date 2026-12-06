/** Convert an .srt subtitle file to WebVTT, including its {i} and {\i1} formatting tags. */
export const convertSrtToVtt = (srt: string): string =>
  "WEBVTT FILE\r\n\r\n".concat(
    srt
      .replace(/\{\\([ibu])\}/g, "</$1>")
      .replace(/\{\\([ibu])1\}/g, "<$1>")
      .replace(/\{([ibu])\}/g, "<$1>")
      .replace(/\{\/([ibu])\}/g, "</$1>")
      .replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2")
      .concat("\r\n\r\n"),
  );

/** The number of cues (timed lines) in a WebVTT file. */
export const countCues = (vtt: string) => (vtt.match(/-->/g) ?? []).length;
