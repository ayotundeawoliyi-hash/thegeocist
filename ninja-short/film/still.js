// Renders stills of one scene: node still.js <url> <scene> <out> "<x,y,z,lx,ly,lz,fov>[;<cam2>...]" [w h t]
// With several cameras, out may hold {i} (replaced by the camera's index).
const { chromium } = require("playwright");
(async () => {
  const [url, scene, out, cams, w = "1080", h = "1920", t = "3"] = process.argv.slice(2);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on("pageerror", (e) => console.log("pageerror:", e.message));
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("console:", m.text().slice(0, 300)); });
  await p.goto(url);
  await p.waitForFunction("typeof window.setup === 'function'", null, { timeout: 60000 });
  const t0 = Date.now(); await p.evaluate((s) => window.setup(s), scene);
  await p.waitForFunction("window.ready === true", null, { timeout: 300000 }); console.log("setup", Date.now() - t0, "ms");
  const list = cams.split(";");
  for (let i = 0; i < list.length; i++) {
    const t1 = Date.now(); await p.evaluate((a) => window.cam(...a), [...list[i].split(",").map(Number), +t]);
    const fn = out.replace("{i}", String(i)); await p.screenshot({ path: fn, type: "jpeg", quality: 93 }); console.log("rendered", fn, Date.now() - t1, "ms");
  }
  await b.close();
})();
