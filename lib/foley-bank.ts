// Original mono foley takes in public/sons/objets.wav. Offsets and lengths in samples.
export const sampleRate = 24000;
export const bank = {
  clap: [0, 16287],
  clac: [16287, 12300],
  don: [28587, 20030],
  ka: [48617, 16021],
  draw: [64638, 28931],
  swing: [93569, 21476],
  sheath: [115045, 24004],
  steel: [139049, 17371],
  armor: [156420, 29183],
  mask: [185603, 19458],
  wheel: [205061, 30146],
  wood: [235207, 15518],
  fan: [250725, 20402],
  wind: [271127, 23027],
  scroll: [294154, 28886],
  roll: [323040, 23914],
  cup: [346954, 31514],
  sip: [378468, 25957],
  glass: [404425, 32715],
  wings: [437140, 32428],
  brush: [469568, 42932],
  coin: [512500, 23287],
  catch: [535787, 18334],
} as const;
export type Take = keyof typeof bank;
