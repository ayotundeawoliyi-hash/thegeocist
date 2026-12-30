// Hero props for the winter short. Full API, placement notes and the verified stills: winter-short/build/props.md.
//   creditCard, scrapeRig, peepholePath, CARD      Earl's card and the frost scrape                  (wprops_card.ts)
//   frostGlass, frostOnMesh, lensFrost             frost that grows, is scraped and re-grows          (wprops_frost.ts)
//   tireGauge                                      Ron's digital gauge, setValue(psi), WARN band at 26 (wprops_gauge.ts)
//   bankSign, snowPillow, icicle                   split-flap time/temperature sign                   (wprops_sign.ts)
//   inflatedGlove                                  the glove demo: shrink(k) = -14 % volume * k        (wprops_glove.ts)
//   sandwichBoard                                  A-frame chalkboard, chalk written stroke by stroke  (wprops_board.ts)
//   wallThermostat, wallClock, dialThermometer, tirePlacard                                         (wprops_wall.ts)
export * from "./wprops_card";
export * from "./wprops_frost";
export * from "./wprops_gauge";
export * from "./wprops_sign";
export * from "./wprops_glove";
export * from "./wprops_board";
export * from "./wprops_wall";
