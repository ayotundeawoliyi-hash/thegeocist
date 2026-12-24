// node film2.js <shots.json> <outdir> <w> <h> <worker> <nworkers> [probeFraction]
// frames f0..f1-1 -> out/main/fNNNNN.jpg; tail frames f1..f1+tail-1 (for the dissolve into the next shot) -> out/tail/fNNNNN.jpg
const { chromium } = require("playwright"); const fs = require("fs");
(async () => {
  const [sj, out, w, h, k, n, probe] = process.argv.slice(2);
  for (const d of ["main", "tail", "probe"]) fs.mkdirSync(`${out}/${d}`, { recursive: true });
  const ALL = JSON.parse(fs.readFileSync(sj)), LASTI = ALL[ALL.length - 1].i;   // the last shot comes to rest
  const only = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null;   // ONLY=7,8 probes just those shots
  const shots = ALL.filter((s) => (only ? only.includes(s.i) : true)).filter((_, j, a) => (only ? j % +n === +k : a[j].i % +n === +k));
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const s of shots) {
    const p = await b.newPage({ viewport: { width: +w, height: +h } });
    p.on("pageerror", (e) => console.log("pageerror:", s.i, e.message));
    await p.goto("http://localhost:8794/shots.html");
    await p.waitForFunction("typeof window.setup === 'function'", null, { timeout: 60000 });
    await p.evaluate((sc) => window.setup(sc), s.scene);
    await p.waitForFunction("window.ready === true", null, { timeout: 300000 });
    const N = s.f1 - s.f0, last = s.f1 + (s.tail || 0), t0 = Date.now();
    const PR = probe ? probe.split(",").map(Number) : [];   // probe: one fraction, or several "0.1,0.5,0.9"
    const list = probe ? PR.map((q) => s.f0 + Math.round(q * (N - 1))) : Array.from({ length: last - s.f0 }, (_, j) => s.f0 + j);
    for (const g of list) {
      const fn = probe ? `${out}/probe/p${String(s.i).padStart(2, "0")}${PR.length > 1 ? "_" + list.indexOf(g) : ""}.jpg` : `${out}/${g < s.f1 ? "main" : "tail"}/f${String(g).padStart(5, "0")}.jpg`;
      if (!probe && fs.existsSync(fn)) continue;
      const u = (g - s.f0) / Math.max(1, N - 1), fin = s.i === LASTI ? 0 : 0.18; let e = u <= 1 ? (1 - fin) * (1 - Math.pow(1 - u, 2.2)) + fin * u : 1 + (u - 1) * (0.15 + fin);
      if (s.ease === 'in') e = u <= 1 ? Math.pow(u, 2.4) : 1 + (u - 1) * 2.4;   // a dive: speeds up into the cut
      if (s.ease === 'io') e = u <= 1 ? 0.5 - 0.5 * Math.cos(Math.PI * u) : 1 + (u - 1) * 0.1;   // a long take: glides the whole way, never parks
      if (s.ease === 'lin') e = u;   // settles but keeps drifting (the last shot comes to rest)
      let c = s.c0.map((v, j) => v + (s.c1[j] - v) * e);
      if (s.arc) {   // Rick's orbit: the camera swings round what it looks at (angle, distance and height lerped about the target)
        const pol = (q) => { const dx = q[0] - q[3], dz = q[2] - q[5]; return [Math.atan2(dz, dx), Math.hypot(dx, dz)]; };
        const [a0, r0] = pol(s.c0), [a1raw, r1] = pol(s.c1); let a1 = a1raw; while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - a0 < -Math.PI) a1 += 2 * Math.PI;
        const a = a0 + (a1 - a0) * e, r = r0 + (r1 - r0) * e;
        c = [c[3] + r * Math.cos(a), c[1], c[5] + r * Math.sin(a), c[3], c[4], c[5], c[6]];
      }
      await p.evaluate((a) => window.cam(...a), [...c, g / 30]);
      await p.screenshot({ path: fn, type: "jpeg", quality: 93 });
    }
    console.log("shot", s.i, Date.now() - t0, "ms");
    await p.close();
  }
  await b.close();
})();
