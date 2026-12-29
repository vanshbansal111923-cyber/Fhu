import {bundle} from "@remotion/bundler";
import {renderStill, selectComposition, openBrowser} from "@remotion/renderer";
import fs from "node:fs";
const sync = JSON.parse(fs.readFileSync("src/data/sync.json"));
const serveUrl = await bundle({entryPoint: "src/index.ts"});
const chromiumOptions = {gl: "swangle"};
const browserExecutable = process.env.BROWSER || null;
const browser = await openBrowser("chrome", {chromiumOptions, browserExecutable});
const composition = await selectComposition({serveUrl, id: "SueVsDoomGchar3D", puppeteerInstance: browser, browserExecutable, chromiumOptions});
const times = [1.5,6,10.5,17,22,24.5,32.5,39,43,51,66,70];
fs.mkdirSync("out/stills", {recursive: true});
for (const [i, t] of times.entries()) {
  const t0 = Date.now();
  await renderStill({serveUrl, composition, frame: Math.round(t * sync.fps), scale: 0.333,
    output: `out/stills/frame_${String(i + 1).padStart(2, "0")}_${Math.round(t)}s.png`,
    puppeteerInstance: browser, browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000});
  console.log(t, "ok", (Date.now() - t0) / 1000, "s");
}
await browser.close({silent: true});
