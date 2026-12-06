// set module "abroad": three quick left-hand-traffic postcards (India golden, Japan dusk, Australia golden).
// One SetModule per place; the builders live in sets/abroad_*.ts.
import type { SetModule } from "../core";
import { INDIA } from "./abroad_india";

export const SETS: SetModule[] = [INDIA];
