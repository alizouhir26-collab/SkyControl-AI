import { bearingDeg, distanceNm, interpolate } from "./geo";
import { DEMO_PHASE_SECONDS, PHASE_ORDER } from "./phases";
import type { FlightPlan, PhaseId, Telemetry } from "./types";

export function demoDurationSeconds(): number {
  return PHASE_ORDER.reduce((sum, phase) => sum + DEMO_PHASE_SECONDS[phase], 0);
}

export function phaseAtDemoTime(elapsed: number): { phase: PhaseId; phaseElapsed: number; phaseDuration: number } {
  let cursor = 0;
  for (const phase of PHASE_ORDER) {
    const duration = DEMO_PHASE_SECONDS[phase];
    if (elapsed < cursor + duration) {
      return { phase, phaseElapsed: elapsed - cursor, phaseDuration: duration };
    }
    cursor += duration;
  }
  const last = PHASE_ORDER[PHASE_ORDER.length - 1];
  return { phase: last, phaseElapsed: DEMO_PHASE_SECONDS[last], phaseDuration: DEMO_PHASE_SECONDS[last] };
}

function airborneProgress(phase: PhaseId, phaseElapsed: number, phaseDuration: number): number {
  const order = ["takeoff", "climb", "cruise", "descent", "approach", "landing"] as PhaseId[];
  const weights = [0.04, 0.16, 0.52, 0.16, 0.08, 0.04];
  let base = 0;
  for (let i = 0; i < order.length; i++) {
    if (order[i] === phase) {
      const local = phaseDuration <= 0 ? 1 : phaseElapsed / phaseDuration;
      return Math.min(1, base + weights[i] * local);
    }
    if (PHASE_ORDER.indexOf(phase) > PHASE_ORDER.indexOf(order[i])) base += weights[i];
  }
  if (PHASE_ORDER.indexOf(phase) > PHASE_ORDER.indexOf("landing")) return 1;
  return 0;
}

export function demoTelemetry(plan: FlightPlan, elapsed: number, now = new Date()): Telemetry {
  const { phase, phaseElapsed, phaseDuration } = phaseAtDemoTime(elapsed);
  const progress = airborneProgress(phase, phaseElapsed, phaseDuration);
  const pos = interpolate(plan.originLat, plan.originLon, plan.destLat, plan.destLon, progress);
  const heading = bearingDeg(plan.originLat, plan.originLon, plan.destLat, plan.destLon);
  const totalNm = Math.max(1, distanceNm(plan.originLat, plan.originLon, plan.destLat, plan.destLon));

  let altitudeFt = 0;
  let agl = 0;
  let gs = 0;
  let vs = 0;
  let onGround = true;
  let parkingBrake = true;
  let engines = false;

  switch (phase) {
    case "boarding":
    case "doors":
      gs = 0;
      break;
    case "pushback":
      parkingBrake = false;
      engines = true;
      gs = 3;
      break;
    case "taxi_out":
      parkingBrake = false;
      engines = true;
      gs = 14 + (phaseElapsed % 5);
      break;
    case "takeoff": {
      parkingBrake = false;
      engines = true;
      const t = phaseElapsed / phaseDuration;
      gs = 20 + t * 140;
      altitudeFt = t > 0.7 ? (t - 0.7) * 800 : 0;
      agl = altitudeFt;
      vs = t > 0.7 ? 1800 : 0;
      onGround = t < 0.72;
      break;
    }
    case "climb": {
      engines = true;
      parkingBrake = false;
      onGround = false;
      const t = phaseElapsed / phaseDuration;
      altitudeFt = 400 + t * (plan.cruiseAltFt - 400);
      agl = altitudeFt;
      gs = 280;
      vs = 1600;
      break;
    }
    case "cruise": {
      engines = true;
      parkingBrake = false;
      onGround = false;
      altitudeFt = plan.cruiseAltFt;
      agl = plan.cruiseAltFt - 800;
      gs = 430;
      vs = Math.sin(elapsed / 7) * 40;
      break;
    }
    case "descent": {
      engines = true;
      parkingBrake = false;
      onGround = false;
      const t = phaseElapsed / phaseDuration;
      altitudeFt = plan.cruiseAltFt - t * (plan.cruiseAltFt - 6000);
      agl = altitudeFt - 400;
      gs = 360;
      vs = -1400;
      break;
    }
    case "approach": {
      engines = true;
      parkingBrake = false;
      onGround = false;
      const t = phaseElapsed / phaseDuration;
      altitudeFt = 6000 - t * 5200;
      agl = Math.max(200, altitudeFt - 200);
      gs = 180;
      vs = -700;
      break;
    }
    case "landing": {
      engines = true;
      parkingBrake = false;
      const t = phaseElapsed / phaseDuration;
      altitudeFt = Math.max(0, 800 - t * 800);
      agl = altitudeFt;
      gs = 140 - t * 50;
      vs = t < 0.7 ? -180 : 0;
      onGround = t > 0.72;
      break;
    }
    case "taxi_in":
      engines = true;
      parkingBrake = false;
      gs = 12;
      break;
    case "arrival":
      engines = false;
      parkingBrake = true;
      gs = 0;
      break;
  }

  void totalNm;

  return {
    lat: pos.lat,
    lon: pos.lon,
    altitudeFt,
    altitudeAglFt: agl,
    groundSpeedKt: gs,
    verticalSpeedFpm: vs,
    heading,
    onGround,
    parkingBrake,
    enginesRunning: engines,
    simTimeIso: now.toISOString(),
    source: "demo",
  };
}

export function demoProgress(elapsed: number): number {
  return Math.max(0, Math.min(1, elapsed / demoDurationSeconds()));
}
