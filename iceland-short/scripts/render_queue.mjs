// Crash-safe segmented render: bundle once, then render short segments with a small pool of browsers.
// Finished segments are kept (seg_AAAAA-BBBBB.mp4) so a crash or container restart only loses the segment in flight;
// re-running the same command skips what is done. A new segment starts only when enough memory is free.
// usage: node scripts/render_queue.mjs <comp> <outDir> [workers=4] [segFrames=96] [minFreeMB=4200]
//   env: PROPS (input props JSON), CRF, PRESET, IMG=png, ENTRY, SCALE (2 = 4K from a 1080x1920 comp). When every segment exists, writes <outDir>/list.txt for ffmpeg concat.
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const [comp, outDir, workers = "4", segN = "96", minFree = "4200"] = process.argv.slice(2);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const availMB = () => { const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync("/proc/meminfo", "utf8")); return m ? Number(m[1]) / 1024 : 1e9; };
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve(process.env.PUBLIC || "public") });
const inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
const composition = await selectComposition({ serveUrl, id: comp, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000 });
const total = composition.durationInFrames, S = Number(segN);
const name = (a, b) => path.join(outDir, `seg_${String(a).padStart(5, "0")}-${String(b).padStart(5, "0")}.mp4`);
const segs = [];
for (let a = 0; a < total; a += S) { const b = Math.min(total - 1, a + S - 1); if (!fs.existsSync(name(a, b))) segs.push([a, b]); }
log(`${comp}: ${total} frames, ${segs.length} segments to render, ${workers} workers`);
const tries = new Map(); let lastStart = 0, failed = 0;
async function worker(w) {
  while (segs.length) {
    // stagger starts and wait for memory, so browsers don't all warm up (and peak) at once
    while (availMB() < Number(minFree) || Date.now() - lastStart < 40000) await sleep(3000);
    const seg = segs.shift(); if (!seg) return; lastStart = Date.now();
    const [a, b] = seg, out = name(a, b), tmp = out.replace(".mp4", ".part.mp4"), t0 = Date.now();
    log(`w${w} start ${a}-${b} (free ${availMB().toFixed(0)} MB)`);
    try {
      await renderMedia({ composition, serveUrl, inputProps, codec: "h264", crf: Number(process.env.CRF || 16),
        ...(process.env.IMG === "png" ? { imageFormat: "png" } : {}), ...(process.env.PRESET ? { x264Preset: process.env.PRESET } : {}), ...(process.env.SCALE ? { scale: Number(process.env.SCALE) } : {}),
        outputLocation: tmp, concurrency: 1, browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000, muted: true, frameRange: [a, b] });
      fs.renameSync(tmp, out);
      log(`w${w} done ${a}-${b} in ${((Date.now() - t0) / 1000).toFixed(0)}s (${(((Date.now() - t0) / 1000) / (b - a + 1)).toFixed(1)} s/frame)`);
    } catch (e) {
      const n = (tries.get(a) ?? 0) + 1; tries.set(a, n);
      log(`w${w} FAIL ${a}-${b} try ${n}: ${String(e?.message ?? e).split("\n")[0]}`);
      if (n < 4) segs.push(seg); else failed++;
      await sleep(20000);
    }
  }
}
await Promise.all(Array.from({ length: Number(workers) }, (_, i) => worker(i + 1)));
const all = []; for (let a = 0; a < total; a += S) all.push(name(a, Math.min(total - 1, a + S - 1)));
const missing = all.filter((f) => !fs.existsSync(f));
if (missing.length) { log(`INCOMPLETE: ${missing.length} segments missing (${failed} gave up)`); process.exit(1); }
fs.writeFileSync(path.join(outDir, "list.txt"), all.map((f) => `file '${path.basename(f)}'`).join("\n") + "\n");
log("ALLDONE");
