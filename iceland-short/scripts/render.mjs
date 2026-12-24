// usage: node scripts/render.mjs <comp> <out.mp4> [scale] [concurrency] [frameRange a-b]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [comp, out, scale = "1", conc = "1", range] = process.argv.slice(2);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve(process.env.PUBLIC || "public") });
const inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
const composition = await selectComposition({ serveUrl, id: comp, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000 });
const t0 = Date.now();
let last = -1;
await renderMedia({ composition, serveUrl, inputProps, codec: "h264", crf: Number(process.env.CRF || 16),
  ...(process.env.IMG === "png" ? { imageFormat: "png" } : process.env.JPEGQ ? { jpegQuality: Number(process.env.JPEGQ) } : {}),
  ...(process.env.PRESET ? { x264Preset: process.env.PRESET } : {}), outputLocation: out, scale: Number(scale), concurrency: Number(conc),
  browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000, muted: true, everyNthFrame: Number(process.env.NTH || 1),
  frameRange: range ? range.split("-").map(Number) : undefined,
  onProgress: ({ renderedFrames }) => { if (renderedFrames !== last && renderedFrames % 10 === 0) { last = renderedFrames; console.log("frames", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } } });
console.log("done", ((Date.now() - t0) / 1000).toFixed(1) + "s");
