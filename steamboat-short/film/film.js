// node film.js <shots.json> <outdir> <w> <h> <worker> <nworkers> [onlyFirstFrame]
const { chromium } = require("playwright"); const fs = require("fs");
(async () => {
  const [sj, out, w, h, k, n, probe] = process.argv.slice(2);
  const shots = JSON.parse(fs.readFileSync(sj)).filter((s) => s.i % +n === +k);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const s of shots) {
    const p = await b.newPage({ viewport: { width: +w, height: +h } });
    p.on("pageerror", (e) => console.log("pageerror:", s.i, e.message));
    await p.goto("http://localhost:8792/shots.html");
    await p.waitForFunction("typeof window.setup === 'function'", null, { timeout: 60000 });
    await p.evaluate((sc) => window.setup(sc), s.scene);
    await p.waitForFunction("window.ready === true", null, { timeout: 300000 });
    const N = s.f1 - s.f0, t0 = Date.now();
    for (let f = 0; f < N; f++) {
      const fn = `${out}/f${String(s.f0 + f).padStart(5, "0")}.jpg`;
      if (!probe && fs.existsSync(fn)) continue;
      const u = N > 1 ? f / (N - 1) : 0, e = 1 - Math.pow(1 - u, 2.2);
      const c = s.c0.map((v, j) => v + (s.c1[j] - v) * e);
      await p.evaluate((a) => window.cam(...a), [...c, (s.f0 + f) / 30]);
      await p.screenshot({ path: probe ? `${out}/probe_${String(s.i).padStart(2, "0")}.jpg` : fn, type: "jpeg", quality: 93 });
      if (probe) break;
    }
    console.log("shot", s.i, N, "frames", Date.now() - t0, "ms");
    await p.close();
  }
  await b.close();
})();
