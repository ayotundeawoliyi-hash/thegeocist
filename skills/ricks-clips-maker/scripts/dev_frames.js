// usage: node frames.js outdir f1,f2,... [w h dpr]
const { chromium } = require("playwright");
(async () => {
  const [out, list, w = "540", h = "960", dpr = "1"] = process.argv.slice(2);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  p.on("console", (m) => { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log("console:", t); });
  p.on("pageerror", (e) => console.log("pageerror:", e.message));
  await p.goto("http://localhost:" + (process.env.PORT || 8768) + "/frame.html"); await p.evaluate(() => { window.addEventListener("error", () => { window.__e = 1; }); });
  let err = null; p.on("pageerror", (e) => { err = e; }); await p.waitForFunction("window.ready === true || window.__e", null, { timeout: 300000 }).catch(() => {}); if (err) { console.log("FAILED", err.message); process.exit(1); }
  for (const f of list.split(",").map(Number)) {
    const t0 = Date.now();
    await p.evaluate((f) => window.renderFrame(f), f);
    await p.screenshot({ path: `${out}/f${String(f).padStart(4, "0")}.png` });
    console.log("frame", f, Date.now() - t0, "ms");
  }
  await b.close();
})();
