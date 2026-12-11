// The Shed cast: the same flat 2D toon painter + card pool as the Barings / Yahoo shorts. The guy (grey hoodie, later
// a chef's whites and toque), his three mates (and the same mates in bad disguises), the caller on the high street,
// the two real guests, a bored waiter, a doorman, a passer-by. Extras x0..x23 come from cast2d.
import { CAST2, Who } from "../yahoo/cast2d";
const add = (k: string, w: Who) => { CAST2[k] = w; };
const HAIR = "#5a3624";
add("guy", { o: { jacket: "#6f7c92", hoodie: true, pants: "#2f3d52", boots: "#f4f1ea", hat: "hair", hair: HAIR }, expr: "smile", seed: 101 });
add("chef", { o: { jacket: "#f6f4ee", buttons: "#2a2a2e", pants: "#2f3d52", boots: "#16161c", hat: "chef", hair: HAIR }, expr: "grin", seed: 101 });
add("f1", { o: { jacket: "#ff8a3a", hoodie: true, pants: "#3b4a6a", boots: "#f4f1ea", hat: "cap", cap: "#2f62c9" }, expr: "grin", seed: 102 });
add("f2", { o: { jacket: "#2fbf8a", pants: "#22242e", boots: "#16161c", hat: "beanie", cap: "#ffd23a" }, expr: "smile", seed: 103 });
add("f3", { o: { jacket: "#f4f2ec", vest: "#e85d9e", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#c98a3a", glasses: "round", build: "stout" }, expr: "laugh", seed: 104 });
// the same mates "disguised" as strangers: fake moustaches, shades, silly hats
add("f1d", { o: { jacket: "#ff8a3a", hoodie: true, pants: "#3b4a6a", boots: "#f4f1ea", hat: "tophat", hair: "#2a201a", moustache: "#2a201a", glasses: "sun" }, expr: "grin", seed: 102 });
add("f2d", { o: { jacket: "#2fbf8a", pants: "#22242e", boots: "#16161c", hat: "beret", cap: "#d8343b", moustache: "#c98a3a", glasses: "round" }, expr: "smile", seed: 103 });
add("f3d", { o: { jacket: "#f4f2ec", vest: "#e85d9e", pants: "#3b3f52", boots: "#5a3b2a", hat: "cap", cap: "#16161c", hair: "#c98a3a", glasses: "sun", beard: "#7a4a2a", build: "stout" }, expr: "laugh", seed: 104 });
add("caller", { o: { jacket: "#e85d9e", dress: "#c25a7a", pants: "#3b3f52", boots: "#16161c", hat: "hair", hair: "#1d1512", scarf: "#ffd23a" }, expr: "grin", seed: 105 });
add("diner", { o: { jacket: "#f4f2ec", vest: "#3a2a4a", tie: "#c8141c", pants: "#2a2d36", boots: "#16161c", hat: "bald", hair: "#9a9590", moustache: "#9a9590", build: "stout", glasses: "round" }, expr: "smile", seed: 106 });
add("guest", { o: { jacket: "#ffc93c", dress: "#4fb3d9", pants: "#3b3f52", boots: "#16161c", hat: "hair", hair: "#7a4a2a" }, expr: "smile", seed: 107 });
add("waiter", { o: { jacket: "#f4f2ec", vest: "#16161c", tie: "#16161c", pants: "#16161c", boots: "#16161c", hat: "hair", hair: "#2b2426" }, expr: "bored", seed: 108 });
add("doorman", { o: { jacket: "#16161c", pants: "#16161c", boots: "#16161c", hat: "bald", glasses: "sun", build: "stout" }, expr: "stern", seed: 109 });
add("passer", { o: { jacket: "#4fb3d9", hoodie: true, pants: "#3b3f52", boots: "#ff6f61", hat: "beanie", cap: "#ff6f61" }, expr: "nervous", seed: 110 });
