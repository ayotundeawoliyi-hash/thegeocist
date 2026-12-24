// The Dutch cast: the guard, his boss, friends, prisoners (orange), Belgian + Norwegian officials, Norwegian prisoners,
// townsfolk, cyclists, tourists. All drawn with toon.ts in hand-drawn mode (wobbly ink, thick-thin outline).
import type { Who } from "../apple/cards";
import type { Outfit } from "../nato/toon";

const pick = <T,>(a: T[], i: number) => a[((i % a.length) + a.length) % a.length];
const JACK = ["#3f9a4a", "#f2c230", "#c8423a", "#5a7fd0", "#8a5ac8", "#e88aa8", "#3fa8a0", "#d9773a", "#6a7280", "#f4f1ea"];
const PANT = ["#2f3a52", "#3b3f52", "#5a4a3a", "#2a2a30", "#3b5b9a"];
const HAIR = ["#3a2a20", "#d0702c", "#f0d27a", "#1c1a1a", "#8a5a3c", "#c9c4bd", "#5a3b2a"];

export const CAST: Record<string, Who> = {
  guard: { o: { jacket: "#2f4f86", pants: "#2a2f3c", boots: "#22242e", hat: "cap", cap: "#22345a", hair: "#c8662a", buttons: "#e8c45a", sash: "#2a2228", badge: "#e8c45a", pocket: true, keys: true, collar: "#dfe6f2" }, extras: [], seed: 3 },
  boss: { o: { jacket: "#6a7280", pants: "#3b3f52", boots: "#22242e", hat: "bald", hair: "#d8d2c8", moustache: "#d8d2c8", glasses: "round", tie: "#f08a2c", build: "stout", pocket: true, collar: "#f4f1ea" }, extras: [], seed: 5 },
  friend1: { o: { jacket: "#3f9a4a", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#d0702c", collar: "#ffffff", pocket: true }, extras: [], seed: 9 },
  friend2: { o: { jacket: "#f2c230", pants: "#2f3a52", boots: "#f4f1ea", hat: "hair", hair: "#1c1a1a", collar: "#ffffff", glasses: "round" }, extras: [], seed: 10 },
  cop: { o: { jacket: "#1d2a4a", pants: "#1d2a4a", boots: "#22242e", hat: "cap", cap: "#1d2a4a", hair: "#3a2a20", badge: "#e8c45a", collar: "#dfe6f2", build: "stout" }, extras: [], seed: 21 },
  judge: { o: { jacket: "#1d1d22", pants: "#1d1d22", boots: "#22242e", hat: "hair", hair: "#e8e4dc", glasses: "round", collar: "#ffffff", coat: true, tie: "#ffffff" }, extras: [], seed: 22 },
  belg: { o: { jacket: "#2a2a30", pants: "#2a2a30", boots: "#22242e", hat: "hair", hair: "#5a3b2a", tie: "#f2c230", collar: "#f4f1ea", moustache: "#5a3b2a" }, extras: [], seed: 23 },
  norway: { o: { jacket: "#1d3a7a", pants: "#2a2f3c", boots: "#22242e", hat: "hair", hair: "#ead48a", tie: "#c8202c", beard: "#ead48a", collar: "#f4f1ea" }, extras: [], seed: 12 },
  guest: { o: { jacket: "#e88aa8", pants: "#f4f1ea", boots: "#c8202c", hat: "hair", hair: "#f0d27a", glasses: "sun", dress: "#e88aa8" }, extras: [], seed: 14 },
};
/** orange-jumpsuit prisoners (Dutch / Belgian) */
export const PRIS = (i: number): Who => ({ o: { jacket: "#f08a2c", pants: "#f08a2c", boots: "#f4f1ea", hat: pick(["hair", "bald", "hair", "beanie"], i), cap: "#3a3d47", hair: pick(HAIR, i + 2), buttons: "#ffffff", collar: "#e07020", pocket: i % 2 === 0, moustache: i % 4 === 1 ? pick(HAIR, i) : undefined, build: i % 3 === 2 ? "stout" : "adult" } as Outfit, extras: [], seed: 30 + i });
/** Norwegian prisoners: grey-blue jumpsuits, blond, beanies, scarves */
export const NOR = (i: number): Who => ({ o: { jacket: pick(["#6f8fb0", "#5a7a9a", "#7d98b4"], i), pants: "#4a5a70", boots: "#f4f1ea", hat: pick(["hair", "beanie", "hair"], i), cap: "#c8202c", hair: pick(["#ead48a", "#f0d27a", "#c9a46a", "#8a5a3c"], i), scarf: i % 2 ? "#c8202c" : undefined, beard: i % 3 === 0 ? "#d8b86a" : undefined, collar: "#f4f1ea", build: i % 4 === 3 ? "stout" : "adult" } as Outfit, extras: [], seed: 60 + i });
/** townsfolk: colourful shirts, collars, pockets, a few dresses / caps / glasses */
export const TOWN = (i: number): Who => ({ o: { jacket: pick(JACK, i * 3 + 1), pants: pick(PANT, i), boots: pick(["#f4f1ea", "#5a3b2a", "#22242e"], i), hat: pick(["hair", "hair", "cap", "hair", "beanie"], i), cap: pick(["#c8423a", "#2f4f86", "#f2c230"], i), hair: pick(HAIR, i * 5 + 3),
  collar: i % 3 ? "#ffffff" : undefined, pocket: i % 2 === 1, glasses: i % 5 === 2 ? "round" : undefined, dress: i % 6 === 4 ? pick(JACK, i + 4) : undefined, moustache: i % 7 === 3 ? pick(HAIR, i) : undefined, build: i % 8 === 5 ? "stout" : i % 11 === 7 ? "kid" : "adult" } as Outfit, extras: [], seed: 100 + i });
/** tourists at the hotel: sunhats replaced by sunglasses, bright shirts */
export const TOUR = (i: number): Who => ({ o: { jacket: pick(["#3fa8a0", "#f2c230", "#e88aa8", "#5a7fd0", "#f4f1ea"], i), pants: pick(["#f4f1ea", "#3b5b9a", "#c9a46a"], i), boots: "#f4f1ea", hat: "hair", hair: pick(HAIR, i + 1), glasses: i % 2 ? "sun" : undefined, collar: "#ffffff", dress: i % 3 === 1 ? "#e88aa8" : undefined } as Outfit, extras: [], seed: 160 + i });

export const who = (k: string): Who => {
  if (CAST[k]) return CAST[k];
  const n = +k.replace(/^[a-z]+/, "");
  if (k.startsWith("p")) return PRIS(n);
  if (k.startsWith("n")) return NOR(n);
  if (k.startsWith("tour")) return TOUR(n);
  return TOWN(n);
};
