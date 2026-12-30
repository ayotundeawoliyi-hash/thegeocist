// preview entry for stn/platforms.ts (bundle this file alone; see dev/preview.ts)
import { preview } from "./preview";
import { build } from "../stn/platforms";
preview(build, { platforms: false });
