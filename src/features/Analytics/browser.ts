/** A short "Browser version · OS" for the analytics table, e.g. "Edge 131 · Linux". Empty if unknown. */
export const describeBrowser = (ua: string): string => {
  const pick = (re: RegExp) => re.exec(ua)?.[1];

  // Order matters: Edge and Opera also say Chrome, and Chrome also says Safari.
  const browsers: [string, RegExp][] = [
    ["Edge", /Edg(?:e|A|iOS)?\/(\d+)/],
    ["Opera", /(?:OPR|OPT)\/(\d+)/],
    ["Vivaldi", /Vivaldi\/(\d+)/],
    ["Samsung", /SamsungBrowser\/(\d+)/],
    ["Firefox", /(?:Firefox|FxiOS)\/(\d+)/],
    ["Chrome", /(?:Chrome|CriOS)\/(\d+)/],
    ["Safari", /Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari/],
  ];
  let browser = "";
  for (const [name, re] of browsers) {
    const version = pick(re);
    if (version) {
      browser = `${name} ${version}`;
      break;
    }
  }

  const systems: [string, RegExp][] = [
    ["Windows", /Windows NT/],
    ["iOS", /iPhone|iPad|iPod/],
    ["Android", /Android/],
    ["ChromeOS", /CrOS/],
    ["macOS", /Mac OS X|Macintosh/],
    ["Linux", /Linux/],
  ];
  const os = systems.find(([, re]) => re.test(ua))?.[0] ?? "";

  return [browser, os].filter(Boolean).join(" · ");
};
