// usage: node scripts/frames.mjs <comp> <outDir> <a-b[,c-d,...]> [scale] [quality]
// Writes f_00000.jpg ... one file per frame. Skips frames that exist, throws away blank (pure white) screenshots and takes them again.
import { bundle } from "@remotion/bundler";
import { renderFrames, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import path from "node:path";
const [comp, out, ranges, scale = "1", q = "94"] = process.argv.slice(2), nth = Number(process.env.NTH || 1);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell", chromiumOptions = { gl: "swangle" };
fs.mkdirSync(out, { recursive: true }); const file = (f) => path.join(out, `f_${String(f).padStart(5, "0")}.jpg`), blank = (n) => n < 52000 * Number(scale) ** 2;
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY), publicDir: path.resolve(process.env.PUBLIC || "public") }), inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
const base = { serveUrl, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000, imageFormat: "jpeg", jpegQuality: Number(q), scale: Number(scale) };
const composition = await selectComposition({ ...base, id: comp }), t0 = Date.now(); let n = 0; const onBrowserLog = (l) => { if (l.type === "error" && !/missing sprite/.test(l.text)) console.log("[error]", l.text.slice(0, 400)); };
for (const r of ranges.split(",")) { const [a, b = a] = r.split("-").map(Number), todo = []; for (let f = a; f <= b; f += nth) if (!fs.existsSync(file(f))) todo.push(f);
  while (todo.length) { const st = todo.length > 1 && todo[1] - todo[0] < 5 ? todo[1] - todo[0] : nth; /* gaps left by an every-second-frame pass are filled in one go */ let k = 1; while (k < todo.length && todo[k] === todo[k - 1] + st) k++; const run = todo.splice(0, k);
    await renderFrames({ ...base, composition, outputDir: null, concurrency: 1, everyNthFrame: st, frameRange: [run[0], run[run.length - 1]], muted: true, onStart: () => undefined, onFrameUpdate: () => undefined, onBrowserLog,
      onFrameBuffer: (buf, f) => { if (blank(buf.length)) { console.log("blank", f); return; } fs.writeFileSync(file(f), buf); if (++n % 10 === 0) console.log("frame", f, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } });
    for (const f of run) for (let i = 0; i < 4 && (!fs.existsSync(file(f)) || blank(fs.statSync(file(f)).size)); i++) { await renderStill({ ...base, composition, frame: f, output: file(f), overwrite: true }); console.log("again", f); } } }
console.log("done", ((Date.now() - t0) / 1000).toFixed(0) + "s"); process.exit(0);
