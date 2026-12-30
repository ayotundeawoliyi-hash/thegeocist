// Our own cast for the ball-pit story, drawn as thick-rimmed 2D cards: the young engineer (yellow cap, blue jacket),
// the rival boss (stout, bald, maroon suit, shades, moustache), the engineer's own boss (grey suit, round glasses),
// the mayor (black suit, red sash, top hat), lab workers in white coats and the hi-vis crew.
import type { Who } from "../apple/cards";
export const CAST: Record<string, Who> = {
  eng: { o: { jacket: "#3a5fc8", pants: "#2a2a30", boots: "#f4f1ea", hat: "cap", cap: "#f2c230", hair: "#3a2a20" }, extras: [], seed: 3 },
  rival: { o: { jacket: "#7a1f2a", pants: "#2a2228", boots: "#22242e", hat: "bald", hair: "#3a2a20", moustache: "#3a2a20", glasses: "sun", tie: "#f2c230", build: "stout" }, extras: [], seed: 2 },
  boss: { o: { jacket: "#5a6472", pants: "#3b3f52", boots: "#22242e", hat: "hair", hair: "#c9c4bd", glasses: "round", tie: "#2f6fd0", build: "stout" }, extras: [], seed: 5 },
  mayor: { o: { jacket: "#1d1d22", pants: "#2a2a30", boots: "#22242e", hat: "tophat", hair: "#8a5a3c", sash: "#c0353a", moustache: "#8a5a3c" }, extras: [], seed: 6 },
};
export const LAB = (i: number): Who => ({ o: { jacket: "#f6f6f4", pants: ["#3b3f52", "#2c2a30"][i % 2], boots: "#22242e", coat: true, hat: "hair", hair: ["#3a2a20", "#c8803a", "#1c1a1a"][i % 3], glasses: i % 2 ? "round" : undefined }, extras: [], seed: 7 + i });
export const CREW = (i: number): Who => ({ o: { jacket: "#f08a2c", pants: ["#2f3a52", "#3b3f52"][i % 2], boots: "#5a3b2a", hat: "cap", cap: ["#f4f1ea", "#f2c230", "#e2453c"][i % 3], hair: ["#7a4a2a", "#1c1a1a", "#c8803a"][i % 3], yoke: "#f4f1ea" }, extras: [], seed: 11 + i });
