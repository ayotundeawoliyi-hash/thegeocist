// The Lombard cast (flat 2D toon cards, the same painter as the Shed / Yahoo shorts): the chef, the whispering couple,
// the next table, the steak man, the sound guy with his meter. Diners filling the room are the cast2d extras x0..x23.
// Keys carry an "lb" prefix so they never collide with another short's cast in the shared CAST2 table.
import { CAST2, Who } from "../yahoo/cast2d";
const add = (k: string, w: Who) => { CAST2[k] = w; };
add("lbChef", { o: { jacket: "#f6f4ee", buttons: "#2a2a2e", pants: "#2f3d52", boots: "#16161c", hat: "chef", hair: "#2b2426", moustache: "#2b2426", build: "stout" }, expr: "smile", seed: 201 });
add("lbHer", { o: { jacket: "#e85d9e", dress: "#b8366e", pants: "#3b3f52", boots: "#16161c", hat: "hair", hair: "#c98a3a" }, expr: "smile", seed: 202 });
add("lbHim", { o: { jacket: "#f4f2ec", vest: "#2f62c9", tie: "#16161c", pants: "#22242e", boots: "#16161c", hat: "hair", hair: "#1d1512", glasses: "round" }, expr: "smile", seed: 203 });
add("lbN1", { o: { jacket: "#2fbf8a", pants: "#3b4a6a", boots: "#5a3b2a", hat: "beret", cap: "#d8343b", hair: "#2a201a" }, expr: "neutral", seed: 204 });
add("lbN2", { o: { jacket: "#ffc93c", dress: "#4fb3d9", pants: "#3b3f52", boots: "#16161c", hat: "hair", hair: "#5a3b2a" }, expr: "neutral", seed: 205 });
add("lbSteak", { o: { jacket: "#c2553f", pants: "#4a2c22", boots: "#16161c", hat: "bald", hair: "#7a4a2a", moustache: "#7a4a2a", beard: "#7a4a2a", build: "stout" }, expr: "grin", seed: 206 });
add("lbSound", { o: { jacket: "#3a4a6a", vest: "#d6ff3a", pants: "#22242e", boots: "#16161c", hat: "headset", hair: "#2a201a", cap: "#16161c" }, expr: "neutral", seed: 207 });
