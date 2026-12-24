// preview entry for stn/track.ts (bundle this file alone; see dev/preview.ts)
import { preview } from "./preview";
import { build } from "../stn/track";
preview(build, { track: false });
