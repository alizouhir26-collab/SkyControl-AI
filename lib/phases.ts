import type { PhaseId, Telemetry } from "./types";

export const PHASE_ORDER: PhaseId[] = [
  "boarding",
  "doors",
  "pushback",
  "taxi_out",
  "takeoff",
  "climb",
  "cruise",
  "descent",
  "approach",
  "landing",
  "taxi_in",
  "arrival",
];

export const PHASE_LABEL_FR: Record<PhaseId, string> = {
  boarding: "Embarquement",
  doors: "Portes fermées",
  pushback: "Repoussage",
  taxi_out: "Roulage départ",
  takeoff: "Décollage",
  climb: "Montée",
  cruise: "Croisière",
  descent: "Descente",
  approach: "Approche",
  landing: "Atterrissage",
  taxi_in: "Roulage arrivée",
  arrival: "Arrivée",
};

export const DEMO_PHASE_SECONDS: Record<PhaseId, number> = {
  boarding: 48,
  doors: 12,
  pushback: 14,
  taxi_out: 26,
  takeoff: 16,
  climb: 32,
  cruise: 70,
  descent: 32,
  approach: 24,
  landing: 12,
  taxi_in: 20,
  arrival: 22,
};

export function phaseIndex(phase: PhaseId): number {
  return PHASE_ORDER.indexOf(phase);
}

export function nextPhase(phase: PhaseId): PhaseId | null {
  const i = phaseIndex(phase);
  return i >= 0 && i < PHASE_ORDER.length - 1 ? PHASE_ORDER[i + 1] : null;
}

export function prevPhase(phase: PhaseId): PhaseId | null {
  const i = phaseIndex(phase);
  return i > 0 ? PHASE_ORDER[i - 1] : null;
}

export function detectPhase(prev: PhaseId, t: Telemetry, cruiseAltFt: number): PhaseId {
  const gs = t.groundSpeedKt;
  const vs = t.verticalSpeedFpm;
  const alt = t.altitudeFt;
  const agl = t.altitudeAglFt;

  if (prev === "arrival") return "arrival";

  if (t.onGround) {
    if (prev === "landing" || prev === "approach" || prev === "taxi_in") {
      if (gs < 8 && t.parkingBrake) return "arrival";
      return gs < 4 && !t.enginesRunning ? "arrival" : "taxi_in";
    }
    if (prev === "takeoff" && gs > 40) return "takeoff";
    if (gs > 50) return "takeoff";
    if (!t.enginesRunning && t.parkingBrake && gs < 2) {
      return "boarding";
    }
    if (t.parkingBrake && t.enginesRunning && gs < 2) {
      return prev === "boarding" ? "doors" : prev === "doors" ? "doors" : prev;
    }
    if (!t.parkingBrake && gs < 3 && (prev === "doors" || prev === "pushback")) return "pushback";
    if (gs >= 3 && gs <= 50) {
      return "taxi_out";
    }
    return prev;
  }

  // airborne
  if (agl < 80 && vs < -50) return "landing";
  if (agl < 2500 && vs < -200) return "approach";
  if (vs < -350 && alt < cruiseAltFt - 800) return "descent";
  if (Math.abs(vs) < 400 && alt > cruiseAltFt - 1500) return "cruise";
  if (vs > 400) return "climb";
  if (alt < cruiseAltFt - 2000 && vs >= -200) return "climb";
  return prev === "boarding" || prev === "doors" || prev === "taxi_out" ? "climb" : prev;
}
