// Face acting for the cards: the face carries the performance (the user: "make the face move"), so faces never sit
// frozen. Mouths flap on the talk frames while a line is spoken, eyes blink every couple of seconds, and reactions
// switch on the key word. Frames are video frames (30 fps).

/** lip flap: talk_0 / talk_1 / talk_2 in a loose pattern, a new mouth every 3-4 frames */
export function talk(f: number, seed = 0) {
  const pat = [0, 2, 1, 2, 0, 1, 2, 1, 0, 2];
  const k = Math.floor((f + seed * 5) / 3.4);
  return `talk_${pat[(k + seed) % pat.length]}`;
}
/** true for the 3 frames of a blink; blinks come every 45-75 frames, offset per person */
export function blinking(f: number, seed = 0) {
  let t = (seed * 37) % 40;
  for (let i = 0; t <= f; i++) { if (f - t < 3) return true; t += 45 + ((seed * 13 + i * 29) % 31); }
  return false;
}
/** a face track: [[frame, face], ...] sorted; the last key at or before f wins. "talk" keys flap the mouth, and
 *  every face except shut-eye ones blinks (blink = the person's own closed-eye face) */
export function faceAt(track: [number, string][], f: number, seed = 0) {
  let face = track[0][1];
  for (const [k, v] of track) if (k <= f) face = v;
  if (face === "talk") return blinking(f, seed) ? "blink" : talk(f, seed);
  const shut = ["content", "blissful", "lol", "laugh", "big_laugh", "giggle", "blink"].includes(face);
  return !shut && blinking(f, seed) ? "blink" : face;
}
/** a punchy squash on a beat: 1 -> sq0 at the hit -> overshoot -> 1 over ~10 frames (sq < 1 squashes) */
export function squashAt(f: number, hit: number, sq0 = 0.9) {
  const t = f - hit; if (t < 0 || t > 12) return 1;
  return 1 + (sq0 - 1) * Math.exp(-t / 3) * Math.cos(t * 0.55);
}
/** a little hop: up and down over n frames, height h */
export function hopAt(f: number, start: number, n = 8, h = 0.12) {
  const t = (f - start) / n; return t < 0 || t > 1 ? 0 : h * 4 * t * (1 - t);
}
