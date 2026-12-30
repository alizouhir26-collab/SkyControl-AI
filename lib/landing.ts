import type { LandingReport } from "./types";

export function gradeLanding(verticalSpeedFpm: number): LandingReport {
  const vs = Math.abs(verticalSpeedFpm);
  if (vs < 160) {
    return {
      verticalSpeedFpm,
      grade: "parfait",
      applause: true,
      feedback: `Toucher à ${Math.round(vs)} ft/min. Atterrissage très doux, les passagers sont rassurés.`,
    };
  }
  if (vs < 280) {
    return {
      verticalSpeedFpm,
      grade: "bon",
      applause: false,
      feedback: `Toucher à ${Math.round(vs)} ft/min. Atterrissage correct, dans les standards ligne.`,
    };
  }
  if (vs < 450) {
    return {
      verticalSpeedFpm,
      grade: "ferme",
      applause: false,
      feedback: `Toucher à ${Math.round(vs)} ft/min. Atterrissage ferme. Un arrondi un peu plus tardif aurait adouci le contact.`,
    };
  }
  return {
    verticalSpeedFpm,
    grade: "dur",
    applause: false,
    feedback: `Toucher à ${Math.round(vs)} ft/min. Atterrissage dur. Les passagers les plus craintifs ont été secoués.`,
  };
}
