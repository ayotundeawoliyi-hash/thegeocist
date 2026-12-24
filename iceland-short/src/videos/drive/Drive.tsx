// "Why some countries drive on the left" (61.3 s voice + a 3.3 s purple crash tail): every set, in story order.
import { makeShort } from "./Short";
import { TOTAL } from "./core";
import { SETS as london } from "./sets/london";
import { SETS as roads } from "./sets/roads";
import { SETS as globe } from "./sets/globe";
import { SETS as abroad } from "./sets/abroad";
import { SETS as history } from "./sets/history";
import { SETS as islands } from "./sets/islands";
import { SETS as texas } from "./sets/texas";

export const DRIVE_FRAMES = TOTAL;
export const DriveShort = makeShort([...london, ...roads, ...globe, ...abroad, ...history, ...islands, ...texas]);
