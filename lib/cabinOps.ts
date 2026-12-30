import type { PhaseId } from "./types";

export function boardingCall(phase: PhaseId, boardingElapsedSec: number): { group: number; label: string } {
  if (phase === "boarding") {
    if (boardingElapsedSec < 16) return { group: 1, label: "Groupe 1" };
    if (boardingElapsedSec < 32) return { group: 2, label: "Groupe 2" };
    return { group: 3, label: "Groupe 3" };
  }
  if (phase === "doors") return { group: 0, label: "Dernier appel" };
  if (phase === "pushback" || phase === "taxi_out") return { group: 0, label: "Porte fermée" };
  if (phase === "arrival") return { group: 0, label: "Arrivé" };
  return { group: 0, label: "En vol" };
}

export function serviceRatio(phase: PhaseId, phaseElapsed: number, phaseDuration: number, launched: boolean): number {
  if (!launched) return 0;
  if (phase === "cruise") {
    const local = phaseDuration <= 0 ? 1 : Math.max(0, Math.min(1, phaseElapsed / phaseDuration));
    return Math.round(local * 100);
  }
  if (phase === "descent" || phase === "approach" || phase === "landing" || phase === "taxi_in" || phase === "arrival") {
    return 100;
  }
  return launched ? 8 : 0;
}

export function announcementStatusFr(status: string): string {
  if (status === "queued") return "en file";
  if (status === "speaking") return "en cours";
  if (status === "done") return "diffusée";
  if (status === "cancelled") return "annulée";
  return status;
}
