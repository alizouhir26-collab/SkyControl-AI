import { clamp } from "./geo";
import type { FlightPlan, Passenger } from "./types";

const FIRST = [
  "Amine", "Salma", "Youssef", "Inès", "Omar", "Lina", "Mehdi", "Nora",
  "Camille", "Lucas", "Sofia", "Hugo", "Aya", "Karim", "Elena", "Adam",
  "Fatima", "Rayan", "Chloé", "Samir", "Maya", "Idriss", "Leila", "Noah",
];

const LAST = [
  "Alaoui", "Benali", "Martin", "Bernard", "Haddad", "Garcia", "Dubois",
  "El Fassi", "Moreau", "Petit", "Amrani", "Laurent", "Bennani", "Roux",
];

const NATIONS = ["Maroc", "France", "Espagne", "Portugal", "Belgique", "Italie", "Canada"];

const SEAT_LETTERS = ["A", "B", "C", "D", "E", "F"];

function mulberry32(seed: number) {
  return function rand() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generatePassengers(plan: FlightPlan, count = 36): Passenger[] {
  const rand = mulberry32(hash(`${plan.flightNumber}-${plan.originIcao}-${plan.destIcao}`));
  const connections = ["Paris", "Madrid", "Lisbonne", "Dubaï", "Londres", "New York"];
  const passengers: Passenger[] = [];
  const used = new Set<string>();
  const reserved = new Set([plan.captainName.toLowerCase(), plan.crewName.toLowerCase()]);

  for (let i = 0; i < count; i++) {
    const row = 2 + Math.floor(i / 6);
    const seat = `${row}${SEAT_LETTERS[i % 6]}`;
    const connecting = rand() > 0.72;
    const fear = Math.round(rand() * 100);
    let name = "";
    for (let attempt = 0; attempt < 40; attempt++) {
      const first = FIRST[Math.floor(rand() * FIRST.length)];
      const last = LAST[Math.floor(rand() * LAST.length)];
      const candidate = `${first} ${last}`;
      if (!used.has(candidate) && !reserved.has(first.toLowerCase())) {
        name = candidate;
        break;
      }
    }
    if (!name) name = `Passager ${i + 1}`;
    used.add(name);
    passengers.push({
      id: `pax-${i + 1}`,
      name,
      nationality: NATIONS[Math.floor(rand() * NATIONS.length)],
      age: 6 + Math.floor(rand() * 72),
      seat,
      fear,
      connecting,
      connectionCity: connecting ? connections[Math.floor(rand() * connections.length)] : null,
      satisfaction: Math.round(78 + rand() * 16),
      mood: fear > 70 ? "inquiet" : "calme",
      cabin: row <= 4 ? "Affaires" : "Économie",
      reaction: connecting ? `Correspondance vers ${connections[Math.floor(rand() * connections.length)]}` : "Installé, ceinture attachée",
    });
  }
  return passengers;
}

export function averageSatisfaction(passengers: Passenger[]): number {
  if (!passengers.length) return 0;
  return Math.round(passengers.reduce((s, p) => s + p.satisfaction, 0) / passengers.length);
}

export function applyFlightStress(
  passengers: Passenger[],
  input: {
    turbulence: boolean;
    hardTaxi: boolean;
    serviceDone: boolean;
    landingFpm?: number;
  },
): Passenger[] {
  return passengers.map((p) => {
    let delta = 0;
    let mood = p.mood;
    if (input.turbulence) {
      delta -= 2 + Math.round(p.fear / 25);
      mood = p.fear > 55 ? "anxieux" : "attentif";
    }
    if (input.hardTaxi) {
      delta -= 1;
      mood = "impatient";
    }
    if (input.serviceDone) {
      delta += 2;
      if (mood === "calme" || mood === "attentif") mood = "satisfait";
    }
    if (typeof input.landingFpm === "number") {
      const vs = Math.abs(input.landingFpm);
      if (vs < 180) {
        delta += 4;
        mood = "soulagé";
      } else if (vs < 320) {
        delta += 1;
      } else if (vs < 500) {
        delta -= 3 + Math.round(p.fear / 40);
        mood = "secoué";
      } else {
        delta -= 8 + Math.round(p.fear / 20);
        mood = "mécontent";
      }
    }
    if (!input.turbulence && !input.hardTaxi && typeof input.landingFpm !== "number" && p.satisfaction < 96) {
      delta += 0;
    }
    const reaction = input.turbulence
      ? mood === "anxieux" ? "A demandé à être rassuré" : "A bouclé sa ceinture"
      : input.hardTaxi
        ? "S'impatiente pendant le roulage"
        : input.serviceDone
          ? "A pris le service cabine"
          : typeof input.landingFpm === "number"
            ? mood === "soulagé" ? "A salué l'atterrissage" : "A commenté le toucher"
            : p.reaction;
    return {
      ...p,
      satisfaction: clamp(Math.round(p.satisfaction + delta), 8, 100),
      mood,
      reaction,
    };
  });
}

export function passengerRemark(passengers: Passenger[], kind: "turbulence" | "landing" | "service"): string {
  const sample = passengers[Math.floor(Math.random() * passengers.length)];
  if (!sample) return "La cabine reste calme.";
  if (kind === "turbulence") {
    return sample.fear > 60
      ? `${sample.name} (${sample.seat}) serre les accoudoirs pendant les turbulences.`
      : `Quelques passagers lèvent les yeux, ${sample.name} reste détendu.`;
  }
  if (kind === "landing") {
    return sample.satisfaction > 80
      ? `${sample.name} applaudit doucement à l'arrivée.`
      : `${sample.name} commente l'atterrissage à voix basse.`;
  }
  return `${sample.name} accepte le service proposé par l'équipage.`;
}
