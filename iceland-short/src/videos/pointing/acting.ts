// Face acting for the cards: the face carries the performance (the user: "make the face move"), so faces never sit
// frozen. Mouths flap on the talk frames while a line is spoken, eyes blink every couple of seconds, and reactions
// switch on the key word. Frames are video frames (30 fps).

/** lip flap: talk_0 / talk_1 / talk_2 in a loose pattern, a new mouth every 3-4 frames */
export function talk(f: number, seed = 0) {
  const pat = [0, 2, 1, 2, 0, 1, 2, 1, 0, 2];
  const k = Math.floor((f + seed * 5) / 3.4);
  return `talk_${pat[(k + seed) % pat.length]}`;
}
/** a friendly spoken call (no angry brows): the open "happy" mouth and the small round "oh" mouth share the same
 *  raised brows and dot eyes, so flapping between them reads as talking, never as shouting in anger */
export function say(f: number, seed = 0) {
  const pat = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0];
  return pat[(Math.floor((f + seed * 5) / 3.4) + seed) % pat.length] ? "happy" : "oh";
}
/** true for the frames of a blink: a blink every 40-75 frames (1.3-2.5 s), offset per person, 3 frames shut; about
 *  one in four is a double blink (shut, open 2 frames, shut again) */
export function blinking(f: number, seed = 0) {
  let t = (seed * 37) % 40;
  for (let i = 0; t <= f; i++) {
    const d = f - t, dbl = (seed * 7 + i * 3) % 4 === 0;
    if (d < 3 || (dbl && d >= 5 && d < 8)) return true;
    t += 40 + ((seed * 13 + i * 29) % 36);
  }
  return false;
}
// the smile family, calm to full: a change between two of these passes through "smile" so the mouth seems to move
const SMILES = ["neutral", "smile", "grin", "happy", "content", "smirk"];
const SHUT = ["content", "blissful", "lol", "laugh", "big_laugh", "giggle", "blink"];
/** the in-between face for a change a -> b (null = a straight swap): smiles go through "smile" for 3 frames, other
 *  changes of expression go through the person's blink for 2 frames (the eyes close as the face changes) */
export function between(a: string, b: string): [string, number] | null {
  if (a === b || a === "talk" || b === "talk" || a === "say" || b === "say") return null;
  if (SMILES.includes(a) && SMILES.includes(b)) return a === "smile" || b === "smile" ? null : ["smile", 3];
  if (SHUT.includes(a) || SHUT.includes(b)) return null;
  return ["blink", 2];
}
/** a face track: [[frame, face], ...] sorted; the last key at or before f wins. "talk" keys flap the mouth, and
 *  every face except shut-eye ones blinks (blink = the person's own closed-eye face). A change of expression plays
 *  its in-between first, so faces move from one look to the next instead of cutting */
export function faceAt(track: [number, string][], f: number, seed = 0) {
  let face = track[0][1], prev = face, at = -1e9;
  for (const [k, v] of track) if (k <= f) { prev = face; face = v; at = k; }
  const tw = at > track[0][0] ? between(prev, face) : null;
  // the sunglasses faces never blink or tween through a bare face (the glasses stay on)
  if (tw && f - at < tw[1] && !(prev.startsWith("cool") && face.startsWith("cool"))) return tw[0];
  if (face.startsWith("cool")) return face;
  if (face === "talk") return blinking(f, seed) ? "blink" : talk(f, seed);
  if (face === "say") return say(f, seed);
  return !SHUT.includes(face) && blinking(f, seed) ? "blink" : face;
}
/** a small whole-body pop on every change of expression (the face "lands"), to multiply into the card's squash */
export function facePop(track: [number, string][], f: number) {
  let sq = 1;
  for (let i = 1; i < track.length; i++) if (track[i][1] !== track[i - 1][1]) sq *= squashAt(f, track[i][0], 0.965);
  return sq;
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
