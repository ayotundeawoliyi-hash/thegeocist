// Render SVG files to transparent PNGs with Chromium (full SVG filter support).
// usage: node render_svg.js scale in1.svg out1.png [in2.svg out2.png ...]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [scale, ...pairs] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: parseFloat(scale) });
  for (let i = 0; i < pairs.length; i += 2) {
    const svg = fs.readFileSync(pairs[i], 'utf8');
    const w = +svg.match(/width="([\d.]+)"/)[1], h = +svg.match(/height="([\d.]+)"/)[1];
    await p.setViewportSize({ width: Math.ceil(w), height: Math.ceil(h) });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: pairs[i + 1], omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  }
  await b.close();
})();
