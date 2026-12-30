// "The Fake Paris of World War I" (65.4 s voice + a short hold on the lit tower): every set, in story order.
import { makeShort } from "./Short";
import { TOTAL } from "./core";
import { SETS as site } from "./sets/site";
import { SETS as sky } from "./sets/sky";
import { SETS as hq } from "./sets/hq";
import { SETS as paris } from "./sets/paris";

export const FAKEPARIS_FRAMES = TOTAL;
export const FakeParisShort = makeShort([...site, ...sky, ...hq, ...paris]);
